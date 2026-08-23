import { unlink } from "fs/promises";
import { join } from "path";
import { ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ApplicationsService } from "../applications/applications.service";
import { DocumentReviewQueueService } from "./document-review-queue.service";
import { Application } from "../applications/entities/application.entity";
import { ApplicationStatus } from "../applications/entities/application.enums";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { UserRole } from "../users/entities/user.entity";
import { ChecklistDto, ChecklistItemDto } from "./dto/checklist-response.dto";
import { UpdateDocumentStatusDto } from "./dto/update-document-status.dto";
import { UploadDocumentDto } from "./dto/upload-document.dto";
import { ApplicationDocument } from "./entities/application-document.entity";
import { AiReviewStatus, DocumentStatus } from "./entities/document.enums";
import { DOCUMENT_CHECKLIST, isRequiredFor } from "./utils/document-checklist";
import { DOCUMENTS_DIRECTORY } from "./utils/document-upload.config";

/** How much a required checklist slot contributes to readiness, by status. */
const READINESS_WEIGHTS: Record<DocumentStatus, number> = {
  [DocumentStatus.APPROVED]: 1,
  [DocumentStatus.UNDER_REVIEW]: 0.5,
  [DocumentStatus.UPLOADED]: 0.5,
  [DocumentStatus.REJECTED]: 0,
};

/** Best-first ordering used to collapse several files in one slot into one status. */
const STATUS_PRECEDENCE: DocumentStatus[] = [
  DocumentStatus.APPROVED,
  DocumentStatus.UNDER_REVIEW,
  DocumentStatus.UPLOADED,
  DocumentStatus.REJECTED,
];

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectRepository(ApplicationDocument)
    private readonly documentsRepository: Repository<ApplicationDocument>,
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    @InjectRepository(ConsultantProfile)
    private readonly consultantProfilesRepository: Repository<ConsultantProfile>,
    private readonly applicationsService: ApplicationsService,
    private readonly reviewQueue: DocumentReviewQueueService,
  ) {}

  async upload(
    applicationId: string,
    user: AuthenticatedUser,
    dto: UploadDocumentDto,
    file: Express.Multer.File,
  ): Promise<ApplicationDocument> {
    // Throws NotFound/Forbidden unless the caller owns, advises on, or admins
    // this application.
    await this.applicationsService.findOne(applicationId, user);

    const document = this.documentsRepository.create({
      applicationId,
      uploadedById: user.id,
      type: dto.type,
      originalName: file.originalname,
      storedName: file.filename,
      url: `/uploads/documents/${file.filename}`,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });

    const saved = await this.documentsRepository.save(document);
    await this.recomputeReadiness(applicationId);
    // Claude reviews the file in the background; the row starts as PENDING.
    await this.reviewQueue.enqueue(saved.id);
    return saved;
  }

  /** Re-runs the automated review, e.g. after a failure. */
  async requestReview(id: string, user: AuthenticatedUser): Promise<ApplicationDocument> {
    const document = await this.findOneOrFail(id);
    await this.applicationsService.findOne(document.applicationId, user);

    document.aiReviewStatus = AiReviewStatus.PENDING;
    document.aiSummary = null;
    document.aiIssues = null;
    document.aiReviewedAt = null;
    const saved = await this.documentsRepository.save(document);

    await this.reviewQueue.enqueue(id);
    return saved;
  }

  async findAllForApplication(
    applicationId: string,
    user: AuthenticatedUser,
  ): Promise<ApplicationDocument[]> {
    await this.applicationsService.findOne(applicationId, user);

    return this.documentsRepository.find({
      where: { applicationId },
      order: { createdAt: "DESC" },
    });
  }

  async getChecklist(applicationId: string, user: AuthenticatedUser): Promise<ChecklistDto> {
    const application = await this.applicationsService.findOne(applicationId, user);
    const documents = await this.documentsRepository.find({
      where: { applicationId },
      order: { createdAt: "DESC" },
    });

    const items: ChecklistItemDto[] = DOCUMENT_CHECKLIST.map((spec) => {
      const slotDocuments = documents.filter((document) => document.type === spec.type);
      return {
        type: spec.type,
        label: spec.label,
        description: spec.description,
        required: isRequiredFor(spec, application.degreeLevel),
        documents: slotDocuments,
        status: bestStatus(slotDocuments),
      };
    });

    const requiredItems = items.filter((item) => item.required);
    const { readinessPercentage, applicationStatus } = await this.recompute(applicationId);

    return {
      applicationId,
      items,
      completedRequired: requiredItems.filter(
        (item) => item.status !== null && item.status !== DocumentStatus.REJECTED,
      ).length,
      totalRequired: requiredItems.length,
      readinessPercentage,
      applicationStatus,
    };
  }

  async updateStatus(
    id: string,
    user: AuthenticatedUser,
    dto: UpdateDocumentStatusDto,
  ): Promise<ApplicationDocument> {
    const document = await this.findOneOrFail(id);
    await this.applicationsService.findOne(document.applicationId, user);

    if (!(await this.canReview(document.applicationId, user))) {
      throw new ForbiddenException("Only the assigned consultant or an admin can review documents");
    }

    document.status = dto.status;
    document.reviewNotes = dto.reviewNotes ?? null;

    const saved = await this.documentsRepository.save(document);
    await this.recomputeReadiness(document.applicationId);
    return saved;
  }

  async remove(id: string, user: AuthenticatedUser): Promise<void> {
    const document = await this.findOneOrFail(id);
    await this.applicationsService.findOne(document.applicationId, user);

    const isAdmin = user.role === UserRole.ADMIN;
    if (!isAdmin && document.uploadedById !== user.id) {
      throw new ForbiddenException("You can only delete documents you uploaded");
    }
    if (!isAdmin && document.status === DocumentStatus.APPROVED) {
      throw new ForbiddenException("An approved document can no longer be deleted");
    }

    await this.documentsRepository.remove(document);

    try {
      await unlink(join(DOCUMENTS_DIRECTORY, document.storedName));
    } catch (error) {
      // The row is already gone; a missing file on disk must not fail the request.
      this.logger.warn(`Could not delete file ${document.storedName}: ${String(error)}`);
    }

    await this.recomputeReadiness(document.applicationId);
  }

  /**
   * Recalculates readiness from the required checklist slots and persists it,
   * moving the application along its status track while it is still in the
   * document-gathering phase.
   */
  async recomputeReadiness(applicationId: string): Promise<number> {
    return (await this.recompute(applicationId)).readinessPercentage;
  }

  private async recompute(
    applicationId: string,
  ): Promise<{ readinessPercentage: number; applicationStatus: ApplicationStatus }> {
    const application = await this.applicationsRepository.findOne({ where: { id: applicationId } });
    if (!application) {
      throw new NotFoundException(`Application with id ${applicationId} not found`);
    }

    const documents = await this.documentsRepository.find({ where: { applicationId } });
    const requiredSpecs = DOCUMENT_CHECKLIST.filter((spec) =>
      isRequiredFor(spec, application.degreeLevel),
    );

    const slotStatuses = requiredSpecs.map((spec) =>
      bestStatus(documents.filter((document) => document.type === spec.type)),
    );

    const score = slotStatuses.reduce(
      (total, status) => total + (status ? READINESS_WEIGHTS[status] : 0),
      0,
    );
    const readinessPercentage = requiredSpecs.length
      ? Math.round((score / requiredSpecs.length) * 100)
      : 0;

    application.readinessPercentage = readinessPercentage;
    application.status = nextStatus(application.status, slotStatuses);
    await this.applicationsRepository.save(application);

    return { readinessPercentage, applicationStatus: application.status };
  }

  private async findOneOrFail(id: string): Promise<ApplicationDocument> {
    const document = await this.documentsRepository.findOne({ where: { id } });
    if (!document) {
      throw new NotFoundException(`Document with id ${id} not found`);
    }
    return document;
  }

  private async canReview(applicationId: string, user: AuthenticatedUser): Promise<boolean> {
    if (user.role === UserRole.ADMIN) return true;
    if (user.role !== UserRole.CONSULTANT) return false;

    const consultantProfile = await this.consultantProfilesRepository.findOne({
      where: { userId: user.id },
    });
    if (!consultantProfile) return false;

    const application = await this.applicationsRepository.findOne({ where: { id: applicationId } });
    return application?.consultantId === consultantProfile.id;
  }
}

function bestStatus(documents: ApplicationDocument[]): DocumentStatus | null {
  if (documents.length === 0) return null;
  return (
    STATUS_PRECEDENCE.find((status) => documents.some((document) => document.status === status)) ??
    null
  );
}

/**
 * Only the document-gathering statuses are automated — once a student has
 * submitted, status is driven by the consultant, not by uploads.
 */
function nextStatus(
  current: ApplicationStatus,
  slotStatuses: (DocumentStatus | null)[],
): ApplicationStatus {
  const automated: ApplicationStatus[] = [
    ApplicationStatus.DRAFT,
    ApplicationStatus.IN_PROGRESS,
    ApplicationStatus.DOCUMENT_REVIEW,
    ApplicationStatus.READY,
  ];
  if (!automated.includes(current)) return current;

  if (slotStatuses.length > 0 && slotStatuses.every((status) => status === DocumentStatus.APPROVED)) {
    return ApplicationStatus.READY;
  }
  if (slotStatuses.some((status) => status !== null)) {
    return ApplicationStatus.DOCUMENT_REVIEW;
  }
  // Everything was removed again — fall back out of the review statuses.
  if (current === ApplicationStatus.DOCUMENT_REVIEW || current === ApplicationStatus.READY) {
    return ApplicationStatus.IN_PROGRESS;
  }
  return current;
}
