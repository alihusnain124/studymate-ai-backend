import { Column, Entity, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { University } from "../../universities/entities/university.entity";
import { DegreeLevel } from "../../applications/entities/application.enums";

@Entity("programs")
export class Program extends AbstractEntity {
  @Column({ type: "varchar", length: 200 })
  name: string;

  @ManyToOne(() => University, (university) => university.programs, { onDelete: "CASCADE" })
  university: University;

  @Column()
  universityId: string;

  @Column({ type: "enum", enum: DegreeLevel })
  degreeLevel: DegreeLevel;

  @Column({ type: "int", nullable: true })
  durationMonths: number | null;

  @Column({ type: "boolean", default: true })
  active: boolean;
}
