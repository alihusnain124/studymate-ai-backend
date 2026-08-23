import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { User } from "../users/entities/user.entity";
import type { AuthenticatedUser } from "./types/authenticated-user.type";
import type { TokenPair } from "./types/token-payload.type";
import { AuthService } from "./auth.service";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResendLoginOtpDto } from "./dto/resend-login-otp.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { LoginChallengeResponseDto, SessionResponseDto } from "./dto/token-pair-response.dto";
import { VerifyEmailDto } from "./dto/verify-email.dto";
import { VerifyLoginOtpDto } from "./dto/verify-login-otp.dto";
import { parseDurationMs } from "./utils/parse-duration";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Post("register")
  @ApiOperation({
    summary: "Register a new student or consultant account",
    description:
      "Credentials only — personal details and the profile picture are collected in onboarding.",
  })
  @ApiSuccessResponse(User, {
    status: HttpStatus.CREATED,
    description: "User registered successfully. A verification email is sent.",
  })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Step 1: verify credentials and email a 6-digit login code" })
  @ApiSuccessResponse(LoginChallengeResponseDto, { description: "Login code sent" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(loginDto.email, loginDto.password);
    await this.authService.initiateLoginOtp(user);
    return { message: "A 6-digit code has been sent to your email.", email: user.email };
  }

  @Public()
  @Post("verify-login-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Step 2: verify the emailed code and establish a session" })
  @ApiSuccessResponse(SessionResponseDto, { description: "Login successful" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED)
  async verifyLoginOtp(
    @Body() dto: VerifyLoginOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, tokens } = await this.authService.verifyLoginOtp(dto.email, dto.code);
    this.setSessionCookies(res, tokens);
    return { user: this.toSummary(user) };
  }

  @Public()
  @Post("resend-login-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Resend the login code" })
  async resendLoginOtp(@Body() dto: ResendLoginOtpDto) {
    await this.authService.resendLoginOtp(dto.email);
    return { message: "If that email has a pending login, a new code has been sent." };
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Exchange the refresh token cookie for a new session" })
  @ApiSuccessResponse(SessionResponseDto, { description: "Session refreshed" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cookieName = this.configService.get<string>("jwt.refreshCookieName") as string;
    try {
      const { user, tokens } = await this.authService.refresh(req.cookies?.[cookieName]);
      this.setSessionCookies(res, tokens);
      return { user: this.toSummary(user) };
    } catch (err) {
      this.clearSessionCookies(res);
      throw err;
    }
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Clear the session cookies" })
  logout(@Res({ passthrough: true }) res: Response) {
    this.clearSessionCookies(res);
    return { message: "Logged out." };
  }

  @Public()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Request a password reset email" })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);
    return { message: "If that email is registered, a reset link has been sent." };
  }

  @Public()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reset a password using a reset token" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto.token, dto.newPassword);
    return { message: "Password updated. You can now log in." };
  }

  @Public()
  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Verify an email address using a verification token" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST)
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.authService.verifyEmail(dto.token);
    return { message: "Email verified." };
  }

  @Get("profile")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get the currently authenticated user" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED)
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  private toSummary(user: User) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      isOnboarded: user.isOnboarded,
      avatarUrl: user.avatarUrl,
    };
  }

  private clearSessionCookies(res: Response) {
    const accessCookieName = this.configService.get<string>("jwt.accessCookieName") as string;
    const refreshCookieName = this.configService.get<string>("jwt.refreshCookieName") as string;
    res.clearCookie(accessCookieName, { path: "/" });
    res.clearCookie(refreshCookieName, { path: "/" });
  }

  private setSessionCookies(res: Response, tokens: TokenPair) {
    const isProduction = this.configService.get<string>("app.env") === "production";
    const accessCookieName = this.configService.get<string>("jwt.accessCookieName") as string;
    const refreshCookieName = this.configService.get<string>("jwt.refreshCookieName") as string;
    const accessExpiresIn = this.configService.get<string>("jwt.expiresIn") as string;
    const refreshExpiresIn = this.configService.get<string>("jwt.refreshExpiresIn") as string;

    res.cookie(accessCookieName, tokens.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: parseDurationMs(accessExpiresIn),
    });

    res.cookie(refreshCookieName, tokens.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: parseDurationMs(refreshExpiresIn),
    });
  }
}
