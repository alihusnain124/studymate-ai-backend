import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, IsNull, LessThan, Not, Repository } from "typeorm";
import { Observable } from "rxjs";
import { ApplicationsService } from "../applications/applications.service";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { UnreadCountDto } from "./dto/unread-count.dto";
import { SendApplicationMessageDto } from "./dto/send-application-message.dto";
import { ApplicationMessage } from "./entities/application-message.entity";
import { MessageBusService } from "./message-bus.service";

const PAGE_SIZE = 50;

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(ApplicationMessage)
    private readonly messagesRepository: Repository<ApplicationMessage>,
    private readonly applicationsService: ApplicationsService,
    private readonly messageBus: MessageBusService,
  ) {}

  /**
   * Returns the newest page first (oldest-to-newest within the page), so the
   * client can render immediately and page backwards with `before`.
   */
  async findAll(
    applicationId: string,
    user: AuthenticatedUser,
    before?: string,
  ): Promise<ApplicationMessage[]> {
    await this.applicationsService.findOne(applicationId, user);

    const messages = await this.messagesRepository.find({
      where: {
        applicationId,
        ...(before ? { createdAt: LessThan(new Date(before)) } : {}),
      },
      order: { createdAt: "DESC" },
      take: PAGE_SIZE,
    });

    return messages.reverse();
  }

  async send(
    applicationId: string,
    user: AuthenticatedUser,
    dto: SendApplicationMessageDto,
  ): Promise<ApplicationMessage> {
    const application = await this.applicationsService.findOne(applicationId, user);

    if (!application.consultantId) {
      throw new BadRequestException(
        "This application has no consultant yet — assign one before messaging.",
      );
    }

    const saved = await this.messagesRepository.save(
      this.messagesRepository.create({
        applicationId,
        senderId: user.id,
        content: dto.content,
      }),
    );

    // Re-read so the eager sender relation is attached for the live payload.
    const message = (await this.messagesRepository.findOne({
      where: { id: saved.id },
    })) as ApplicationMessage;

    await this.messageBus.publish(message);
    return message;
  }

  /** Marks everything the other party sent on this thread as read. */
  async markRead(applicationId: string, user: AuthenticatedUser): Promise<void> {
    await this.applicationsService.findOne(applicationId, user);

    await this.messagesRepository.update(
      { applicationId, senderId: Not(user.id), readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  /** Unread totals per application, for badges on the dashboard. */
  async unreadCounts(user: AuthenticatedUser): Promise<UnreadCountDto[]> {
    const applications = await this.applicationsService.findAllForUser(user);
    if (applications.length === 0) return [];

    const rows = await this.messagesRepository
      .createQueryBuilder("message")
      .select("message.applicationId", "applicationId")
      .addSelect("COUNT(*)", "unread")
      .where({
        applicationId: In(applications.map((application) => application.id)),
        senderId: Not(user.id),
        readAt: IsNull(),
      })
      .groupBy("message.applicationId")
      .getRawMany<{ applicationId: string; unread: string }>();

    return rows.map((row) => ({
      applicationId: row.applicationId,
      unread: Number(row.unread),
    }));
  }

  /** Live feed of new messages on one thread, for the SSE endpoint. */
  async stream(
    applicationId: string,
    user: AuthenticatedUser,
  ): Promise<Observable<ApplicationMessage>> {
    await this.applicationsService.findOne(applicationId, user);
    return this.messageBus.subscribe(applicationId);
  }
}
