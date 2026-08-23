import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApplicationsModule } from "../applications/applications.module";
import { ApplicationMessage } from "./entities/application-message.entity";
import { MessageBusService } from "./message-bus.service";
import { ApplicationMessagesController, MessagesController } from "./messages.controller";
import { MessagesService } from "./messages.service";

@Module({
  imports: [TypeOrmModule.forFeature([ApplicationMessage]), ApplicationsModule],
  controllers: [ApplicationMessagesController, MessagesController],
  providers: [MessagesService, MessageBusService],
  exports: [MessagesService],
})
export class MessagesModule {}
