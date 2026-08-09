import { Column, Entity, ManyToOne, OneToMany } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { Country } from "../../countries/entities/country.entity";
import { Program } from "../../programs/entities/program.entity";

@Entity("universities")
export class University extends AbstractEntity {
  @Column({ type: "varchar", length: 200 })
  name: string;

  @ManyToOne(() => Country, (country) => country.universities, { onDelete: "CASCADE" })
  country: Country;

  @Column()
  countryId: string;

  @Column({ type: "varchar", nullable: true })
  city: string | null;

  @Column({ type: "varchar", nullable: true })
  website: string | null;

  @Column({ type: "boolean", default: true })
  active: boolean;

  @OneToMany(() => Program, (program) => program.university)
  programs: Program[];
}
