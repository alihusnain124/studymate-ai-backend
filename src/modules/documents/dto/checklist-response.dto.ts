import { ApiProperty } from "@nestjs/swagger";
import { ApplicationStatus } from "../../applications/entities/application.enums";
import { DocumentStatus, DocumentType } from "../entities/document.enums";
import { ApplicationDocument } from "../entities/application-document.entity";

export class ChecklistItemDto {
  @ApiProperty({ enum: DocumentType })
  type: DocumentType;

  @ApiProperty()
  label: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ description: "Required for this application's degree level" })
  required: boolean;

  @ApiProperty({ type: [ApplicationDocument] })
  documents: ApplicationDocument[];

  @ApiProperty({
    enum: DocumentStatus,
    nullable: true,
    description: "Best status across the uploaded files for this slot",
  })
  status: DocumentStatus | null;
}

export class ChecklistDto {
  @ApiProperty()
  applicationId: string;

  @ApiProperty({ type: [ChecklistItemDto] })
  items: ChecklistItemDto[];

  @ApiProperty({ description: "Required slots with at least one non-rejected upload" })
  completedRequired: number;

  @ApiProperty()
  totalRequired: number;

  @ApiProperty({ description: "Recomputed readiness percentage, also saved on the application" })
  readinessPercentage: number;

  @ApiProperty({ enum: ApplicationStatus, description: "Application status after the recompute" })
  applicationStatus: ApplicationStatus;
}
