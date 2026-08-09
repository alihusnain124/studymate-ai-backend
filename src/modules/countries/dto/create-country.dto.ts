import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateCountryDto {
  @ApiProperty({ example: "United Kingdom" })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: "UK" })
  @IsString()
  @MinLength(2)
  @MaxLength(2)
  code: string;

  @ApiProperty({ example: "🇬🇧" })
  @IsString()
  flagEmoji: string;

  @ApiProperty({ example: "UK Home Office / UKVI", required: false })
  @IsOptional()
  @IsString()
  visaAuthority?: string;
}
