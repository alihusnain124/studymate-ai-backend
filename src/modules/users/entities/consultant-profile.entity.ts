import { Column, Entity, JoinColumn, JoinTable, ManyToMany, OneToMany, OneToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { User } from "./user.entity";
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
