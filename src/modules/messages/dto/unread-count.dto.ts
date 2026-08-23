import { ApiProperty } from "@nestjs/swagger";

export class UnreadCountDto {
  @ApiProperty()
  applicationId: string;

  @ApiProperty()
  unread: number;
}
