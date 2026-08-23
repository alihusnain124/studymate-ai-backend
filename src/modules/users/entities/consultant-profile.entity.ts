import { Column, Entity, JoinColumn, JoinTable, ManyToMany, OneToMany, OneToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { User } from "./user.entity";
import { Gender } from "./profile.enums";
import { Country } from "../../countries/entities/country.entity";
import { Application } from "../../applications/entities/application.entity";

@Entity("consultant_profiles")
export class ConsultantProfile extends AbstractEntity {
  @OneToOne(() => User, (user) => user.consultantProfile, { onDelete: "CASCADE" })
  @JoinColumn()
  user: User;

  @Column()
  userId: string;

  @Column({ type: "varchar", nullable: true })
  agencyName: string | null;

  @Column({ type: "varchar", nullable: true })
  phone: string | null;

  @Column({ type: "varchar", nullable: true })
  title: string | null;

  @Column({ type: "text", nullable: true })
  bio: string | null;

  @Column({ type: "decimal", precision: 3, scale: 2, nullable: true })
  rating: string | null;

  @Column({ type: "boolean", default: true })
  isAvailable: boolean;

  // ---- Personal details, collected during onboarding ----

  @Column({ type: "varchar", length: 150, nullable: true })
  fatherName: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  gender: Gender | null;

  @Column({ type: "date", nullable: true })
  dateOfBirth: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  nationality: string | null;

  /** National identity number (CNIC for Pakistan), stored as entered. */
  @Column({ type: "varchar", length: 30, nullable: true })
  cnic: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  passportNumber: string | null;

  @Column({ type: "text", nullable: true })
  officeAddress: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  city: string | null;

  /** Agency/advisor registration or licence number, where one is issued. */
  @Column({ type: "varchar", length: 60, nullable: true })
  licenseNumber: string | null;

  @Column({ type: "int", nullable: true })
  yearsOfExperience: number | null;

  @Column({ type: "varchar", nullable: true })
  websiteUrl: string | null;

  @ManyToMany(() => Country)
  @JoinTable({
    name: "consultant_profile_countries",
    joinColumn: { name: "consultantProfileId", referencedColumnName: "id" },
    inverseJoinColumn: { name: "countryId", referencedColumnName: "id" },
  })
  countries: Country[];

  @OneToMany(() => Application, (application) => application.consultant)
  applications: Application[];
}
