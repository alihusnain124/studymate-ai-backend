import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Gender } from "../entities/profile.enums";
import { CNIC_PATTERN } from "./update-student-profile.dto";

/**
 * What a consultant fills in during their own onboarding — personal identity
 * plus the practice details students see. Distinct from the consultants
 * module's admin-facing DTO, which also carries rating/availability.
 */
export class UpdateMyConsultantProfileDto {
  @ApiProperty({ example: "Ayesha Khan" })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fullName: string;

  @ApiProperty({ example: "Nadeem Khan" })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fatherName: string;

  @ApiPropertyOptional({ enum: Gender })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiProperty({ example: "1988-02-09", description: "ISO date" })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ example: "+92 300 1234567" })
  @IsString()
  @MinLength(6)
  @MaxLength(30)
  phone: string;

  @ApiPropertyOptional({ example: "Pakistani" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationality?: string;

  @ApiProperty({ example: "35202-1234567-1", description: "National identity number (CNIC)" })
  @Matches(CNIC_PATTERN, { message: "CNIC must be 13 digits, e.g. 35202-1234567-1" })
  cnic: string;

  @ApiPropertyOptional({ example: "AB1234567", description: "Optional" })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  passportNumber?: string;

  @ApiPropertyOptional({ example: "Horizon Education Consultants" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  agencyName?: string;

  @ApiPropertyOptional({ example: "Senior Study Abroad Consultant" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ description: "Shown to students choosing a consultant" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @ApiPropertyOptional({ example: "REG-2019-4471" })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  licenseNumber?: string;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  yearsOfExperience?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  officeAddress?: string;

  @ApiPropertyOptional({ example: "Islamabad" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: "https://horizon-education.pk" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  websiteUrl?: string;

  @ApiPropertyOptional({ type: [String], description: "Destination countries this consultant covers" })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  countryIds?: string[];
}
