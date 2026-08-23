import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AiModule } from "../ai/ai.module";
import { ApplicationsModule } from "../applications/applications.module";
import { DocumentsModule } from "../documents/documents.module";
import { ChatController } from "./chat.controller";
import { ChatService } from "./chat.service";
import { ChatMessage } from "./entities/chat-message.entity";
import { Conversation } from "./entities/conversation.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, ChatMessage]),
    AiModule,
    ApplicationsModule,
    DocumentsModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
