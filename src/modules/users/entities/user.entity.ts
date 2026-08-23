import { Exclude } from "class-transformer";
import { Column, Entity, Index, OneToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { StudentProfile } from "./student-profile.entity";
import { ConsultantProfile } from "./consultant-profile.entity";

export enum UserRole {
  STUDENT = "student",
  CONSULTANT = "consultant",
  ADMIN = "admin",
}

@Entity("users")
export class User extends AbstractEntity {
  @Index({ unique: true })
  @Column({ type: "varchar", length: 255 })
  email: string;

  @Exclude()
  @Column({ type: "varchar", length: 255, select: false })
  password: string;

  @Column({ type: "varchar", length: 150 })
  fullName: string;

  @Column({ type: "enum", enum: UserRole, default: UserRole.STUDENT })
  role: UserRole;

  @Column({ type: "boolean", default: true })
  isActive: boolean;

  @Column({ type: "boolean", default: false })
  isEmailVerified: boolean;

  @Column({ type: "varchar", nullable: true })
  avatarUrl: string | null;

  /** Set once the personal-details onboarding form has been submitted. */
  @Column({ type: "boolean", default: false })
  isOnboarded: boolean;

  @Exclude()
  @Column({ type: "varchar", nullable: true, select: false })
  emailVerificationTokenHash: string | null;

  @Exclude()
  @Column({ type: "timestamptz", nullable: true, select: false })
  emailVerificationExpires: Date | null;

  @Exclude()
  @Column({ type: "varchar", nullable: true, select: false })
  passwordResetTokenHash: string | null;

  @Exclude()
  @Column({ type: "timestamptz", nullable: true, select: false })
  passwordResetExpires: Date | null;

  @OneToOne(() => StudentProfile, (profile) => profile.user)
  studentProfile?: StudentProfile;

  @OneToOne(() => ConsultantProfile, (profile) => profile.user)
  consultantProfile?: ConsultantProfile;
}
