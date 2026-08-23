import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateConversationDto {
  @ApiProperty({ required: false, description: "Application this chat is about" })
  @IsOptional()
  @IsUUID()
  applicationId?: string;

  @ApiProperty({ required: false, description: "Defaults to a generated title" })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;
}
