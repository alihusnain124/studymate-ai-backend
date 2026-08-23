import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { UserRole } from "../entities/user.entity";

export class CreateUserDto {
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

  @ApiProperty({ enum: UserRole, required: false, default: UserRole.STUDENT })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiProperty({ required: false, description: "Public URL of an uploaded profile picture" })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
