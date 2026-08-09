import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, JwtSignOptions } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { randomBytes, randomInt, createHash } from "crypto";
import type { Redis } from "ioredis";
import { REDIS_CLIENT } from "../../redis/redis.constants";
import { User, UserRole } from "../users/entities/user.entity";
import { UsersService } from "../users/users.service";
import { MailQueueService } from "../mail/mail-queue.service";
import { InvitationsService } from "../invitations/invitations.service";
import { RegisterDto } from "./dto/register.dto";
import { TokenPair, TokenPayload } from "./types/token-payload.type";

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 1h
const LOGIN_OTP_TTL_SECONDS = 10 * 60; // 10m — enforced natively by Redis EX
const loginOtpKey = (userId: string) => `login-otp:${userId}`;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly mailQueueService: MailQueueService,
    private readonly invitationsService: InvitationsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async register(registerDto: RegisterDto): Promise<User> {
    const user = await this.usersService.create(registerDto);

    if (registerDto.invitationToken && user.role === UserRole.STUDENT) {
      try {
        await this.invitationsService.acceptByRegistration(
          registerDto.invitationToken,
          user.email,
          user.id,
        );
      } catch (error) {
        // Never fail registration over a stale/invalid invite link.
        this.logger.warn(`Could not link invitation on registration: ${(error as Error).message}`);
      }
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(rawToken);
    const expires = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);
    await this.usersService.setEmailVerificationToken(user.id, tokenHash, expires);

    const frontendUrl = this.configService.get<string>("app.frontendUrl") as string;
    const link = `${frontendUrl}/verify-email?token=${rawToken}`;
    try {
      await this.mailQueueService.enqueueVerificationEmail(user.email, link);
    } catch (error) {
      this.logger.error("Failed to enqueue verification email", error as Error);
    }

    return user;
  }

  async validateUser(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmailWithPassword(email);

    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("User account is disabled");
    }

    return user;
  }

  /** Step 1 of login: password already checked — generate and email a 6-digit OTP. */
  async initiateLoginOtp(user: User): Promise<void> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const codeHash = this.hashToken(code);

    await this.redis.set(loginOtpKey(user.id), codeHash, "EX", LOGIN_OTP_TTL_SECONDS);

    try {
      await this.mailQueueService.enqueueLoginOtpEmail(user.email, code);
    } catch (error) {
      this.logger.error("Failed to enqueue login OTP email", error as Error);
    }
  }

  /** Step 2 of login: verify the emailed OTP and issue session tokens. */
  async verifyLoginOtp(email: string, code: string): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException("Invalid or expired code");
    }

    const key = loginOtpKey(user.id);
    const storedHash = await this.redis.get(key);

    if (!storedHash || storedHash !== this.hashToken(code)) {
      throw new UnauthorizedException("Invalid or expired code");
    }

    await this.redis.del(key);

    const tokens = await this.issueTokens({ sub: user.id, email: user.email, role: user.role });
    return { user, tokens };
  }

  async refresh(refreshToken: string | undefined): Promise<{ user: User; tokens: TokenPair }> {
    if (!refreshToken) {
      throw new UnauthorizedException("Missing refresh token");
    }

    let payload: TokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(refreshToken, {
        secret: this.configService.get<string>("jwt.refreshSecret"),
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const user = await this.usersService.findOne(payload.sub).catch(() => null);

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const tokens = await this.issueTokens({ sub: user.id, email: user.email, role: user.role });
    return { user, tokens };
  }

  /** Resends a login OTP. Silent no-op for unknown emails (anti-enumeration). */
  async resendLoginOtp(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return;
    }
    await this.initiateLoginOtp(user);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);

    // Always behave the same whether or not the email exists, so the
    // response can't be used to enumerate registered accounts.
    if (!user) {
      return;
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(rawToken);
    const expires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    await this.usersService.setPasswordResetToken(user.id, tokenHash, expires);

    const frontendUrl = this.configService.get<string>("app.frontendUrl") as string;
    const link = `${frontendUrl}/reset-password?token=${rawToken}`;
    try {
      await this.mailQueueService.enqueuePasswordResetEmail(user.email, link);
    } catch (error) {
      this.logger.error("Failed to enqueue password reset email", error as Error);
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const user = await this.usersService.findByPasswordResetTokenHash(tokenHash);

    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      throw new BadRequestException("Invalid or expired reset token");
    }

    await this.usersService.resetPassword(user.id, newPassword);
  }

  async verifyEmail(token: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const user = await this.usersService.findByEmailVerificationTokenHash(tokenHash);

    if (!user || !user.emailVerificationExpires || user.emailVerificationExpires < new Date()) {
      throw new BadRequestException("Invalid or expired verification token");
    }

    await this.usersService.markEmailVerified(user.id);
  }

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  private async issueTokens(payload: TokenPayload): Promise<TokenPair> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>("jwt.secret"),
        expiresIn: this.configService.get<string>("jwt.expiresIn"),
      } as JwtSignOptions),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>("jwt.refreshSecret"),
        expiresIn: this.configService.get<string>("jwt.refreshExpiresIn"),
      } as JwtSignOptions),
    ]);

    return { accessToken, refreshToken };
  }
}
