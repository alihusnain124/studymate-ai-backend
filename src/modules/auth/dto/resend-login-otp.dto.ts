import { ApiProperty } from "@nestjs/swagger";
import { IsEmail } from "class-validator";

export class ResendLoginOtpDto {
  @ApiProperty({ example: "jane.doe@example.com" })
  @IsEmail()
  email: string;
}
