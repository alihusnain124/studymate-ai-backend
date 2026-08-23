import { readFile } from "fs/promises";
import { join } from "path";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AiService } from "../ai/ai.service";
import { ApplicationDocument, type AiReviewIssue } from "./entities/application-document.entity";
import { AiReviewStatus } from "./entities/document.enums";
import {
  DOCUMENT_REVIEW_SYSTEM_PROMPT,
  DOCUMENT_REVIEW_TOOL,
  buildReviewPrompt,
} from "./utils/document-review.prompt";
import { DOCUMENTS_DIRECTORY } from "./utils/document-upload.config";

interface ReviewResult {
  matchesExpectedType: boolean;
  legible: boolean;
  summary: string;
  issues: AiReviewIssue[];
}

@Injectable()
export class DocumentReviewService {
  private readonly logger = new Logger(DocumentReviewService.name);

  constructor(
    @InjectRepository(ApplicationDocument)
    private readonly documentsRepository: Repository<ApplicationDocument>,
    private readonly aiService: AiService,
  ) {}

  /**
   * Reviews one document with Claude and writes the verdict back onto the row.
   * Never throws for the caller's sake — the outcome lives in `aiReviewStatus`.
   */
  async review(documentId: string): Promise<void> {
    const document = await this.documentsRepository.findOne({ where: { id: documentId } });
    if (!document) {
      throw new NotFoundException(`Document with id ${documentId} not found`);
    }

    if (!this.aiService.isConfigured) {
      await this.documentsRepository.update(documentId, {
        aiReviewStatus: AiReviewStatus.SKIPPED,
        aiReviewedAt: new Date(),
      });
      return;
    }

    await this.documentsRepository.update(documentId, {
      aiReviewStatus: AiReviewStatus.PROCESSING,
    });

    try {
      const file = await readFile(join(DOCUMENTS_DIRECTORY, document.storedName));

      const result = await this.aiService.analyzeFile<ReviewResult>({
        base64: file.toString("base64"),
        mimeType: document.mimeType,
        systemPrompt: DOCUMENT_REVIEW_SYSTEM_PROMPT,
        userPrompt: buildReviewPrompt(document.type, document.originalName),
        tool: DOCUMENT_REVIEW_TOOL,
      });

      const issues = [...(result.issues ?? [])];
      // The mismatch and legibility flags matter more than anything the model
      // wrote in prose, so surface them as issues in their own right.
      if (!result.matchesExpectedType) {
        issues.unshift({
          severity: "error",
          message: "This file does not look like the document type it was uploaded as.",
        });
      }
      if (!result.legible) {
        issues.unshift({
          severity: "error",
          message: "Parts of this document are unreadable — upload a clearer scan.",
        });
      }

      await this.documentsRepository.update(documentId, {
        aiReviewStatus: AiReviewStatus.COMPLETED,
        aiSummary: result.summary,
        aiIssues: issues,
        aiReviewedAt: new Date(),
      });

      this.logger.log(`Reviewed document ${documentId}: ${issues.length} issue(s)`);
    } catch (error) {
      this.logger.error(`Review failed for document ${documentId}: ${String(error)}`);
      await this.documentsRepository.update(documentId, {
        aiReviewStatus: AiReviewStatus.FAILED,
        aiReviewedAt: new Date(),
      });
    }
  }
}
