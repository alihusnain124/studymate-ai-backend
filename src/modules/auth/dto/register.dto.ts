import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { UserRole } from "../../users/entities/user.entity";

const SELF_REGISTERABLE_ROLES = [UserRole.STUDENT, UserRole.CONSULTANT] as const;

export class RegisterDto {
  @ApiProperty({ example: "jane.doe@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "StrongP@ssw0rd", minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @ApiProperty({ example: "Jane Doe" })
  @IsString()
  @MaxLength(150)
  fullName: string;

  @ApiProperty({
    enum: SELF_REGISTERABLE_ROLES,
    default: UserRole.STUDENT,
    required: false,
    description: "Admin accounts cannot be created through registration.",
  })
  @IsOptional()
  @IsIn(SELF_REGISTERABLE_ROLES)
  role?: UserRole;

  @ApiProperty({
    required: false,
    description: "Token from a consultant invitation email/link",
  })
  @IsOptional()
  @IsString()
  invitationToken?: string;
}
