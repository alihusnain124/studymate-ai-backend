import { Column, Entity, Index, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { Application } from "../../applications/entities/application.entity";
import { User } from "../../users/entities/user.entity";
import { AiReviewStatus, DocumentStatus, DocumentType } from "./document.enums";

export { AiReviewStatus, DocumentStatus, DocumentType };

export interface AiReviewIssue {
  severity: "info" | "warning" | "error";
  message: string;
}

@Entity("application_documents")
export class ApplicationDocument extends AbstractEntity {
  @Index()
  @ManyToOne(() => Application, { onDelete: "CASCADE" })
  application: Application;

  @Column()
  applicationId: string;

  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
  uploadedBy: User | null;

  @Column({ type: "uuid", nullable: true })
  uploadedById: string | null;

  @Column({ type: "enum", enum: DocumentType })
  type: DocumentType;

  /** Name the file had on the uploader's machine — shown in the UI. */
  @Column({ type: "varchar", length: 255 })
  originalName: string;

  /** Randomised name on disk, and the public path it is served from. */
  @Column({ type: "varchar", length: 255 })
  storedName: string;

  @Column({ type: "varchar" })
  url: string;

  @Column({ type: "varchar", length: 100 })
  mimeType: string;

  @Column({ type: "int" })
  sizeBytes: number;

  @Column({ type: "enum", enum: DocumentStatus, default: DocumentStatus.UPLOADED })
  status: DocumentStatus;

  /** Consultant's manual note when approving or rejecting. */
  @Column({ type: "text", nullable: true })
  reviewNotes: string | null;

  @Column({ type: "enum", enum: AiReviewStatus, default: AiReviewStatus.PENDING })
  aiReviewStatus: AiReviewStatus;

  @Column({ type: "text", nullable: true })
  aiSummary: string | null;

  @Column({ type: "jsonb", nullable: true })
  aiIssues: AiReviewIssue[] | null;

  @Column({ type: "timestamptz", nullable: true })
  aiReviewedAt: Date | null;
}
