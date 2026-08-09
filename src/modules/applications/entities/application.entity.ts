import { Column, Entity, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { StudentProfile } from "../../users/entities/student-profile.entity";
import { ConsultantProfile } from "../../users/entities/consultant-profile.entity";
import { Country } from "../../countries/entities/country.entity";
import { University } from "../../universities/entities/university.entity";
import { Program } from "../../programs/entities/program.entity";
import { ApplicationStatus, DegreeLevel, IntakeTerm } from "./application.enums";

export { ApplicationStatus, DegreeLevel, IntakeTerm };

@Entity("applications")
export class Application extends AbstractEntity {
  @ManyToOne(() => StudentProfile, (student) => student.applications, { onDelete: "CASCADE" })
  student: StudentProfile;

  @Column()
  studentId: string;

  @ManyToOne(() => Country, { onDelete: "RESTRICT" })
  country: Country;

  @Column()
  countryId: string;

  @ManyToOne(() => University, { onDelete: "RESTRICT" })
  university: University;

  @Column()
  universityId: string;

  @ManyToOne(() => Program, { onDelete: "RESTRICT" })
  program: Program;

  @Column()
  programId: string;

  @Column({ type: "enum", enum: DegreeLevel })
  degreeLevel: DegreeLevel;

  @Column({ type: "enum", enum: IntakeTerm })
  intakeTerm: IntakeTerm;

  @Column({ type: "int" })
  intakeYear: number;

  @ManyToOne(() => ConsultantProfile, (consultant) => consultant.applications, {
    nullable: true,
    onDelete: "SET NULL",
  })
  consultant: ConsultantProfile | null;

  @Column({ type: "uuid", nullable: true })
  consultantId: string | null;

  @Column({ type: "enum", enum: ApplicationStatus, default: ApplicationStatus.DRAFT })
  status: ApplicationStatus;

  @Column({ type: "int", default: 0 })
  readinessPercentage: number;
}
