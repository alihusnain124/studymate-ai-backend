import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { DocumentStatus } from "../entities/document.enums";

export class UpdateDocumentStatusDto {
  @ApiProperty({ enum: DocumentStatus })
  @IsEnum(DocumentStatus)
  status: DocumentStatus;

  @ApiProperty({ required: false, description: "Reason shown to the student" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}
