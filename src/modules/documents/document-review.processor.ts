import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { DocumentReviewService } from "./document-review.service";
import {
  DOCUMENT_REVIEW_QUEUE,
  type DocumentReviewJobData,
} from "./document-review-queue.service";

@Processor(DOCUMENT_REVIEW_QUEUE)
export class DocumentReviewProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentReviewProcessor.name);

  constructor(private readonly documentReviewService: DocumentReviewService) {
    super();
  }

  async process(job: Job<DocumentReviewJobData>): Promise<void> {
    this.logger.log(`Reviewing document ${job.data.documentId} (job ${job.id})`);
    await this.documentReviewService.review(job.data.documentId);
  }
}
