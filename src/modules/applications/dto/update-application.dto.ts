import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, Max, Min } from "class-validator";
import { ApplicationStatus, DegreeLevel, IntakeTerm } from "../entities/application.enums";

export class UpdateApplicationDto {
  @ApiProperty({ enum: DegreeLevel, required: false })
  @IsOptional()
  @IsEnum(DegreeLevel)
  degreeLevel?: DegreeLevel;

  @ApiProperty({ enum: IntakeTerm, required: false })
  @IsOptional()
  @IsEnum(IntakeTerm)
  intakeTerm?: IntakeTerm;

  @ApiProperty({ example: 2027, required: false })
  @IsOptional()
  @IsInt()
  @Min(2024)
  @Max(2035)
  intakeYear?: number;

  @ApiProperty({ enum: ApplicationStatus, required: false })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}
