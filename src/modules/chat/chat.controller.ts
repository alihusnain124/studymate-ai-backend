import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { ChatService } from "./chat.service";
import { CreateConversationDto } from "./dto/create-conversation.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { Conversation } from "./entities/conversation.entity";

@ApiTags("chat")
@ApiBearerAuth()
@Controller("chat/conversations")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({ summary: "Start a conversation, optionally about an application" })
  @ApiSuccessResponse(Conversation, { status: HttpStatus.CREATED })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateConversationDto) {
    return this.chatService.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: "List your conversations, most recent first" })
  @ApiSuccessResponse(Conversation, { isArray: true })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.chatService.findAllForUser(user);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a conversation with its full message history" })
  @ApiSuccessResponse(Conversation)
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  findOne(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.findOneWithMessages(id, user);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a conversation and its messages" })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: "Conversation deleted" })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  remove(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.remove(id, user);
  }

  /**
   * Server-sent events. Each frame is one JSON object:
   *   {"type":"delta","text":"..."}   incremental reply text
   *   {"type":"done","message":{...}} the saved assistant message
   *   {"type":"error","message":"..."} generation failed
   *
   * Written straight to the response — the global ResponseInterceptor skips
   * handlers that have already sent headers.
   */
  @Post(":id/messages")
  @ApiOperation({ summary: "Send a message and stream the assistant's reply (SSE)" })
  @ApiResponse({ status: HttpStatus.OK, description: "text/event-stream of reply chunks" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  async sendMessage(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendMessageDto,
    @Res() res: Response,
  ): Promise<void> {
    const stream = this.chatService.streamReply(id, user, dto);

    // Anything thrown before the first chunk (no access, AI not configured)
    // surfaces as a normal JSON error response, because nothing is sent yet.
    const first = await stream.next();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const send = (payload: unknown) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

    try {
      let current = first;
      while (!current.done) {
        send({ type: "delta", text: current.value });
        current = await stream.next();
      }
      send({ type: "done", message: current.value });
    } catch (error) {
      send({
        type: "error",
        message: error instanceof Error ? error.message : "The assistant stopped unexpectedly.",
      });
    } finally {
      res.end();
    }
  }
}
