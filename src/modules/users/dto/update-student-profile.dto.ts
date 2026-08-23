import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { Gender, MaritalStatus } from "../entities/profile.enums";

/** 13 digits, with or without the conventional 5-7-1 dashes. */
export const CNIC_PATTERN = /^\d{5}-?\d{7}-?\d$/;

export class UpdateStudentProfileDto {
  @ApiProperty({ example: "Jane Doe" })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fullName: string;

  @ApiProperty({ example: "John Doe" })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fatherName: string;

  @ApiPropertyOptional({ example: "Mary Doe" })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  motherName?: string;

  @ApiPropertyOptional({ enum: Gender })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({ enum: MaritalStatus })
  @IsOptional()
  @IsEnum(MaritalStatus)
  maritalStatus?: MaritalStatus;

  @ApiProperty({ example: "2002-04-17", description: "ISO date" })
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

  @ApiPropertyOptional({ example: "AB1234567", description: "Optional — leave blank if none yet" })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  passportNumber?: string;

  @ApiPropertyOptional({ example: "2030-09-01", description: "ISO date" })
  @IsOptional()
  @IsDateString()
  passportExpiry?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @ApiPropertyOptional({ example: "Lahore" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: "FSc Pre-Engineering" })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  highestQualification?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  emergencyContactName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  emergencyContactPhone?: string;
}
