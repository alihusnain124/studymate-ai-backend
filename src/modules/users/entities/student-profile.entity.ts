import { Column, Entity, JoinColumn, OneToMany, OneToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { User } from "./user.entity";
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

  @OneToMany(() => Application, (application) => application.student)
  applications: Application[];
}
