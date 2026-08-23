import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AiModule } from "../ai/ai.module";
import { ApplicationsModule } from "../applications/applications.module";
import { Application } from "../applications/entities/application.entity";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { ApplicationDocumentsController, DocumentsController } from "./documents.controller";
import { DocumentsService } from "./documents.service";
import { DocumentReviewService } from "./document-review.service";
import { DocumentReviewProcessor } from "./document-review.processor";
import {
  DOCUMENT_REVIEW_QUEUE,
  DocumentReviewQueueService,
} from "./document-review-queue.service";
import { ApplicationDocument } from "./entities/application-document.entity";
import { documentUploadOptions } from "./utils/document-upload.config";

@Module({
  imports: [
    TypeOrmModule.forFeature([ApplicationDocument, Application, ConsultantProfile]),
    MulterModule.register(documentUploadOptions),
    ApplicationsModule,
    AiModule,
    BullModule.registerQueue({ name: DOCUMENT_REVIEW_QUEUE }),
  ],
  controllers: [ApplicationDocumentsController, DocumentsController],
  providers: [
    DocumentsService,
    DocumentReviewService,
    DocumentReviewQueueService,
    DocumentReviewProcessor,
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
