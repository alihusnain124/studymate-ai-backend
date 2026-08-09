import { ApiProperty } from "@nestjs/swagger";
import { IsUUID, ValidateIf } from "class-validator";

export class AssignConsultantDto {
  @ApiProperty({
    nullable: true,
    description: "Consultant profile id, or null to unassign (self-manage).",
  })
  @ValidateIf((o: AssignConsultantDto) => o.consultantId !== null)
  @IsUUID()
  consultantId: string | null;
}
