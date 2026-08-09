import { Column, Entity, Index, OneToMany } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { University } from "../../universities/entities/university.entity";

@Entity("countries")
export class Country extends AbstractEntity {
  @Index({ unique: true })
  @Column({ type: "varchar", length: 100 })
  name: string;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 2 })
  code: string;

  @Column({ type: "varchar", length: 8 })
  flagEmoji: string;

  @Column({ type: "varchar", nullable: true })
  visaAuthority: string | null;

  @Column({ type: "boolean", default: true })
  active: boolean;

  @OneToMany(() => University, (university) => university.country)
  universities: University[];
}
