import { Column, Entity, Index, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { Application } from "../../applications/entities/application.entity";
import { User } from "../../users/entities/user.entity";

/**
 * One message in the conversation between a student and the consultant
 * assigned to their application. The application itself is the thread.
 */
@Entity("application_messages")
@Index(["applicationId", "createdAt"])
export class ApplicationMessage extends AbstractEntity {
  @ManyToOne(() => Application, { onDelete: "CASCADE" })
  application: Application;

  @Column()
  applicationId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE", eager: true })
  sender: User;

  @Column()
  senderId: string;

  @Column({ type: "text" })
  content: string;

  /** Set when the recipient opens the thread. */
  @Column({ type: "timestamptz", nullable: true })
  readAt: Date | null;
}
