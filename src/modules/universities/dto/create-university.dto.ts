import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateUniversityDto {
  @ApiProperty({ example: "University of Manchester" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty()
  @IsUUID()
  countryId: string;

  @ApiProperty({ example: "Manchester", required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ example: "https://manchester.ac.uk", required: false })
  @IsOptional()
  @IsString()
  website?: string;
}
