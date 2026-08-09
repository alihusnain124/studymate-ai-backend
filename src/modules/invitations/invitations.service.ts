import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { createHash, randomBytes } from "crypto";
import { Repository } from "typeorm";
import { Invitation, InvitationStatus } from "./entities/invitation.entity";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { UserRole } from "../users/entities/user.entity";
import { UsersService } from "../users/users.service";
import { MailQueueService } from "../mail/mail-queue.service";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { CreateInvitationDto } from "./dto/create-invitation.dto";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface InvitationLookup {
  email: string;
  consultantId: string;
  consultantName: string;
  status: InvitationStatus;
  expired: boolean;
  existingAccount: boolean;
}

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(Invitation)
    private readonly invitationsRepository: Repository<Invitation>,
    @InjectRepository(ConsultantProfile)
    private readonly consultantProfilesRepository: Repository<ConsultantProfile>,
    private readonly usersService: UsersService,
    private readonly mailQueueService: MailQueueService,
    private readonly configService: ConfigService,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateInvitationDto): Promise<Invitation> {
    const consultantProfile = await this.consultantProfilesRepository.findOne({
      where: { userId: user.id },
    });
    if (!consultantProfile) {
      throw new ForbiddenException("Only consultant accounts can invite students");
    }

    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser && existingUser.role !== UserRole.STUDENT) {
      throw new BadRequestException("This email belongs to a non-student account");
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    let invitation = await this.invitationsRepository.findOne({
      where: {
        email: dto.email,
        consultantId: consultantProfile.id,
        status: InvitationStatus.PENDING,
      },
    });

    if (invitation) {
      invitation.tokenHash = tokenHash;
      invitation.expiresAt = expiresAt;
    } else {
      invitation = this.invitationsRepository.create({
        email: dto.email,
        consultantId: consultantProfile.id,
        tokenHash,
        expiresAt,
      });
    }
    invitation = await this.invitationsRepository.save(invitation);

    const frontendUrl = this.configService.get<string>("app.frontendUrl") as string;
    const link = `${frontendUrl}/invite/${rawToken}`;
    try {
      await this.mailQueueService.enqueueConsultantInvitationEmail(dto.email, user.fullName, link);
    } catch (error) {
      this.logger.error("Failed to enqueue consultant invitation email", error as Error);
    }

    return invitation;
  }

  async getByToken(rawToken: string): Promise<InvitationLookup> {
    const invitation = await this.findByRawToken(rawToken);
    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    const existingUser = await this.usersService.findByEmail(invitation.email);

    return {
      email: invitation.email,
      consultantId: invitation.consultantId,
      consultantName: invitation.consultant.user.fullName,
      status: invitation.status,
      expired: invitation.expiresAt < new Date(),
      existingAccount: !!existingUser,
    };
  }

  async acceptByStudent(rawToken: string, user: AuthenticatedUser): Promise<{ consultantId: string }> {
    const invitation = await this.findByRawToken(rawToken);
    if (!invitation) {
      throw new NotFoundException("Invitation not found");
    }

    await this.assertPendingAndUnexpired(invitation);

    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException("This invitation was sent to a different email");
    }

    await this.invitationsRepository.update(invitation.id, {
      status: InvitationStatus.ACCEPTED,
      acceptedByUserId: user.id,
    });

    return { consultantId: invitation.consultantId };
  }

  /** Called from AuthService.register() — never exposed as its own route. */
  async acceptByRegistration(rawToken: string, email: string, userId: string): Promise<void> {
    const invitation = await this.findByRawToken(rawToken);
    if (!invitation) {
      throw new BadRequestException("Invalid invitation");
    }

    await this.assertPendingAndUnexpired(invitation);

    if (invitation.email.toLowerCase() !== email.toLowerCase()) {
      throw new BadRequestException("Invitation email mismatch");
    }

    await this.invitationsRepository.update(invitation.id, {
      status: InvitationStatus.ACCEPTED,
      acceptedByUserId: userId,
    });
  }

  private async assertPendingAndUnexpired(invitation: Invitation): Promise<void> {
    if (invitation.status === InvitationStatus.PENDING && invitation.expiresAt < new Date()) {
      await this.invitationsRepository.update(invitation.id, { status: InvitationStatus.EXPIRED });
      invitation.status = InvitationStatus.EXPIRED;
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("This invitation is no longer valid");
    }
  }

  private findByRawToken(rawToken: string): Promise<Invitation | null> {
    return this.invitationsRepository
      .createQueryBuilder("invitation")
      .leftJoinAndSelect("invitation.consultant", "consultant")
      .leftJoinAndSelect("consultant.user", "user")
      .addSelect("invitation.tokenHash")
      .where("invitation.tokenHash = :hash", { hash: this.hashToken(rawToken) })
      .getOne();
  }

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }
}
