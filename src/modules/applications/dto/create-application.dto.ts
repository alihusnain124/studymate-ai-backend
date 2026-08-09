import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import { DegreeLevel, IntakeTerm } from "../entities/application.enums";

export class CreateApplicationDto {
  @ApiProperty({
    required: false,
    description: "Optional consultant profile id chosen during onboarding",
  })
  @IsOptional()
  @IsUUID()
  consultantId?: string;

  @ApiProperty()
  @IsUUID()
  countryId: string;

  @ApiProperty()
  @IsUUID()
  universityId: string;

  @ApiProperty()
  @IsUUID()
  programId: string;

  @ApiProperty({ enum: DegreeLevel })
  @IsEnum(DegreeLevel)
  degreeLevel: DegreeLevel;

  @ApiProperty({ enum: IntakeTerm })
  @IsEnum(IntakeTerm)
  intakeTerm: IntakeTerm;

  @ApiProperty({ example: 2027 })
  @IsInt()
  @Min(2024)
  @Max(2035)
  intakeYear: number;
}
