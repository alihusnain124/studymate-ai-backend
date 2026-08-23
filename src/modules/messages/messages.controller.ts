import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Request, Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { SendApplicationMessageDto } from "./dto/send-application-message.dto";
import { UnreadCountDto } from "./dto/unread-count.dto";
import { ApplicationMessage } from "./entities/application-message.entity";
import { MessagesService } from "./messages.service";

/** Keeps proxies from closing an idle stream. */
const HEARTBEAT_INTERVAL_MS = 25000;

@ApiTags("messages")
@ApiBearerAuth()
@Controller("applications/:applicationId/messages")
export class ApplicationMessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  @ApiOperation({ summary: "Message history for an application, oldest first" })
  @ApiQuery({ name: "before", required: false, description: "ISO timestamp to page backwards" })
  @ApiSuccessResponse(ApplicationMessage, { isArray: true })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  findAll(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query("before") before?: string,
  ) {
    return this.messagesService.findAll(applicationId, user, before);
  }

  @Post()
  @ApiOperation({ summary: "Send a message to the other party on this application" })
  @ApiSuccessResponse(ApplicationMessage, { status: HttpStatus.CREATED })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  send(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendApplicationMessageDto,
  ) {
    return this.messagesService.send(applicationId, user, dto);
  }

  @Post("read")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Mark the other party's messages on this thread as read" })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: "Thread marked read" })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  markRead(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.messagesService.markRead(applicationId, user);
  }

  /**
   * Server-sent events, one JSON frame per new message. Written directly to the
   * response; the global ResponseInterceptor skips handlers that already sent
   * headers.
   */
  @Get("stream")
  @ApiOperation({ summary: "Live feed of new messages on this thread (SSE)" })
  @ApiResponse({ status: HttpStatus.OK, description: "text/event-stream of messages" })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  async stream(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // Access is checked before any header goes out, so failures stay JSON.
    const messages$ = await this.messagesService.stream(applicationId, user);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const subscription = messages$.subscribe((message) => {
      res.write(`data: ${JSON.stringify(message)}\n\n`);
    });

    const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_INTERVAL_MS);

    req.on("close", () => {
      clearInterval(heartbeat);
      subscription.unsubscribe();
      res.end();
    });
  }
}

@ApiTags("messages")
@ApiBearerAuth()
@Controller("messages")
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get("unread")
  @ApiOperation({ summary: "Unread message counts across your applications" })
  @ApiSuccessResponse(UnreadCountDto, { isArray: true })
  unreadCounts(@CurrentUser() user: AuthenticatedUser) {
    return this.messagesService.unreadCounts(user);
  }
}
