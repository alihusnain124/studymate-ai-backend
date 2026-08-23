import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AiService, type AiChatMessage } from "../ai/ai.service";
import { ApplicationsService } from "../applications/applications.service";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { DocumentsService } from "../documents/documents.service";
import { DocumentStatus } from "../documents/entities/document.enums";
import {
  APPLICATION_STATUS_LABELS,
  DEGREE_LEVEL_LABELS,
  INTAKE_TERM_LABELS,
} from "../applications/entities/application.labels";
import { CreateConversationDto } from "./dto/create-conversation.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { ChatMessage } from "./entities/chat-message.entity";
import { ChatRole } from "./entities/chat.enums";
import { Conversation } from "./entities/conversation.entity";

/** Keeps the request bounded — older turns fall out of the window. */
const HISTORY_LIMIT = 30;

const BASE_SYSTEM_PROMPT = `You are StudyMate AI, an assistant inside a study-abroad application platform.
You help students with university applications, student visas, required documents, deadlines, funding and test requirements.

Guidelines:
- Be concise and concrete. Prefer short paragraphs and tight bullet lists.
- Use the application context below whenever it is relevant; never contradict it.
- Visa and admission rules change and vary by nationality — say when something must be confirmed with the official source, and name that source (embassy, university admissions page).
- Never invent deadlines, fees, or acceptance decisions. If you do not know, say so.
- You cannot upload documents, change the application, or contact anyone on the student's behalf; tell them where in the app to do it instead.
- Do not give legal or immigration-law advice; point to a licensed adviser or the student's consultant for that.`;

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationsRepository: Repository<Conversation>,
    @InjectRepository(ChatMessage)
    private readonly messagesRepository: Repository<ChatMessage>,
    private readonly aiService: AiService,
    private readonly applicationsService: ApplicationsService,
    private readonly documentsService: DocumentsService,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateConversationDto): Promise<Conversation> {
    if (dto.applicationId) {
      // Throws unless the caller may see this application.
      await this.applicationsService.findOne(dto.applicationId, user);
    }

    const conversation = this.conversationsRepository.create({
      userId: user.id,
      applicationId: dto.applicationId ?? null,
      title: dto.title ?? "New chat",
    });

    return this.conversationsRepository.save(conversation);
  }

  findAllForUser(user: AuthenticatedUser): Promise<Conversation[]> {
    return this.conversationsRepository.find({
      where: { userId: user.id },
      order: { lastMessageAt: "DESC", createdAt: "DESC" },
    });
  }

  async findOne(id: string, user: AuthenticatedUser): Promise<Conversation> {
    const conversation = await this.conversationsRepository.findOne({ where: { id } });

    if (!conversation) {
      throw new NotFoundException(`Conversation with id ${id} not found`);
    }
    if (conversation.userId !== user.id) {
      throw new ForbiddenException("This conversation belongs to someone else");
    }

    return conversation;
  }

  async findOneWithMessages(
    id: string,
    user: AuthenticatedUser,
  ): Promise<Conversation & { messages: ChatMessage[] }> {
    const conversation = await this.findOne(id, user);
    const messages = await this.messagesRepository.find({
      where: { conversationId: id },
      order: { createdAt: "ASC" },
    });

    return { ...conversation, messages };
  }

  async remove(id: string, user: AuthenticatedUser): Promise<void> {
    const conversation = await this.findOne(id, user);
    await this.conversationsRepository.remove(conversation);
  }

  /**
   * Persists the student's message, streams Claude's reply out chunk by chunk,
   * then persists the assembled reply. The caller is responsible for pushing
   * the chunks down the wire.
   */
  async *streamReply(
    conversationId: string,
    user: AuthenticatedUser,
    dto: SendMessageDto,
  ): AsyncGenerator<string, ChatMessage, undefined> {
    const conversation = await this.findOne(conversationId, user);

    const userMessage = await this.messagesRepository.save(
      this.messagesRepository.create({
        conversationId,
        role: ChatRole.USER,
        content: dto.content,
      }),
    );

    // The first question doubles as the conversation title.
    if (conversation.title === "New chat") {
      conversation.title = dto.content.slice(0, 80);
    }
    conversation.lastMessageAt = userMessage.createdAt;
    await this.conversationsRepository.save(conversation);

    const history = await this.messagesRepository.find({
      where: { conversationId },
      order: { createdAt: "DESC" },
      take: HISTORY_LIMIT,
    });

    const messages: AiChatMessage[] = history
      .reverse()
      .map((message) => ({
        role: message.role === ChatRole.USER ? ("user" as const) : ("assistant" as const),
        content: message.content,
      }));

    const systemPrompt = await this.buildSystemPrompt(conversation, user);

    let reply = "";
    for await (const chunk of this.aiService.streamChat(messages, systemPrompt)) {
      reply += chunk;
      yield chunk;
    }

    const assistantMessage = await this.messagesRepository.save(
      this.messagesRepository.create({
        conversationId,
        role: ChatRole.ASSISTANT,
        content: reply,
      }),
    );

    conversation.lastMessageAt = assistantMessage.createdAt;
    await this.conversationsRepository.save(conversation);

    return assistantMessage;
  }

  /**
   * Grounds the assistant in this student's actual application and outstanding
   * documents, so answers are specific instead of generic.
   */
  private async buildSystemPrompt(
    conversation: Conversation,
    user: AuthenticatedUser,
  ): Promise<string> {
    const sections = [BASE_SYSTEM_PROMPT, `The person you are talking to is ${user.fullName}.`];

    if (conversation.applicationId) {
      const application = await this.applicationsService.findOne(conversation.applicationId, user);
      const checklist = await this.documentsService.getChecklist(conversation.applicationId, user);

      const missing = checklist.items
        .filter((item) => item.required && item.status === null)
        .map((item) => item.label);
      const rejected = checklist.items
        .filter((item) => item.status === DocumentStatus.REJECTED)
        .map((item) => item.label);

      sections.push(
        [
          "Application context:",
          `- Destination: ${application.country?.name ?? "unknown"}`,
          `- University: ${application.university?.name ?? "unknown"}`,
          `- Program: ${application.program?.name ?? "unknown"}`,
          `- Degree level: ${DEGREE_LEVEL_LABELS[application.degreeLevel]}`,
          `- Intake: ${INTAKE_TERM_LABELS[application.intakeTerm]} ${application.intakeYear}`,
          `- Status: ${APPLICATION_STATUS_LABELS[application.status]}`,
          `- Readiness: ${checklist.readinessPercentage}% (${checklist.completedRequired} of ${checklist.totalRequired} required documents uploaded)`,
          `- Consultant: ${application.consultant?.user?.fullName ?? "none — the student manages this application themselves"}`,
          `- Still missing: ${missing.length ? missing.join(", ") : "nothing"}`,
          `- Rejected and needing a re-upload: ${rejected.length ? rejected.join(", ") : "nothing"}`,
        ].join("\n"),
      );
    }

    return sections.join("\n\n");
  }
}
