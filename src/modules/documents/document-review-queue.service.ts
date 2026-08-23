import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";

export interface DocumentReviewJobData {
  documentId: string;
}

export const DOCUMENT_REVIEW_QUEUE = "document-review";

@Injectable()
export class DocumentReviewQueueService {
  constructor(
    @InjectQueue(DOCUMENT_REVIEW_QUEUE)
    private readonly queue: Queue<DocumentReviewJobData>,
  ) {}

  enqueue(documentId: string) {
    return this.queue.add(
      "review",
      { documentId },
      {
        attempts: 2,
        backoff: { type: "exponential", delay: 10000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    );
  }
}
