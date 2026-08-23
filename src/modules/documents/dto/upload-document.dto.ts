import { ApiProperty } from "@nestjs/swagger";
import { IsEnum } from "class-validator";
import { DocumentType } from "../entities/document.enums";

export class UploadDocumentDto {
  @ApiProperty({ enum: DocumentType, description: "Checklist slot this file belongs to" })
  @IsEnum(DocumentType)
  type: DocumentType;
}
