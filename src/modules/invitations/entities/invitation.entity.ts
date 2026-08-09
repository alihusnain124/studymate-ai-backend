import { Exclude } from "class-transformer";
import { Column, Entity, Index, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { ConsultantProfile } from "../../users/entities/consultant-profile.entity";
import { User } from "../../users/entities/user.entity";

export enum InvitationStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
  EXPIRED = "expired",
}

@Entity("invitations")
export class Invitation extends AbstractEntity {
  @Index()
  @Column({ type: "varchar", length: 255 })
  email: string;

  @ManyToOne(() => ConsultantProfile, { onDelete: "CASCADE" })
  consultant: ConsultantProfile;

  @Column()
  consultantId: string;

  @Exclude()
  @Index({ unique: true })
  @Column({ type: "varchar", select: false })
  tokenHash: string;

  @Column({ type: "enum", enum: InvitationStatus, default: InvitationStatus.PENDING })
  status: InvitationStatus;

  @Column({ type: "timestamptz" })
  expiresAt: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  acceptedByUser: User | null;

  @Column({ type: "uuid", nullable: true })
  acceptedByUserId: string | null;
}
