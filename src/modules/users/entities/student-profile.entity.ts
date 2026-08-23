import { Column, Entity, JoinColumn, OneToMany, OneToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { User } from "./user.entity";
import { Gender, MaritalStatus } from "./profile.enums";
import { Application } from "../../applications/entities/application.entity";

@Entity("student_profiles")
export class StudentProfile extends AbstractEntity {
  @OneToOne(() => User, (user) => user.studentProfile, { onDelete: "CASCADE" })
  @JoinColumn()
  user: User;

  @Column()
  userId: string;

  @Column({ type: "varchar", nullable: true })
  phone: string | null;

  @Column({ type: "date", nullable: true })
  dateOfBirth: string | null;

  // ---- Personal details, collected during onboarding ----

  @Column({ type: "varchar", length: 150, nullable: true })
  fatherName: string | null;

  @Column({ type: "varchar", length: 150, nullable: true })
  motherName: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  gender: Gender | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  maritalStatus: MaritalStatus | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  nationality: string | null;

  /** National identity number (CNIC for Pakistan), stored as entered. */
  @Column({ type: "varchar", length: 30, nullable: true })
  cnic: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  passportNumber: string | null;

  @Column({ type: "date", nullable: true })
  passportExpiry: string | null;

  @Column({ type: "text", nullable: true })
  address: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  city: string | null;

  @Column({ type: "varchar", length: 150, nullable: true })
  highestQualification: string | null;

  @Column({ type: "varchar", length: 150, nullable: true })
  emergencyContactName: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  emergencyContactPhone: string | null;

  @OneToMany(() => Application, (application) => application.student)
  applications: Application[];
}
