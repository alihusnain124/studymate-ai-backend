import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from "class-validator";
import { DegreeLevel } from "../../applications/entities/application.enums";

export class CreateProgramDto {
  @ApiProperty({ example: "MSc Computer Science" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty()
  @IsUUID()
  universityId: string;

  @ApiProperty({ enum: DegreeLevel })
  @IsEnum(DegreeLevel)
  degreeLevel: DegreeLevel;

  @ApiProperty({ example: 24, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  durationMonths?: number;
}
