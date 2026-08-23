import { Column, Entity, Index, ManyToOne, OneToMany } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { Application } from "../../applications/entities/application.entity";
import { User } from "../../users/entities/user.entity";
import { ChatMessage } from "./chat-message.entity";

@Entity("conversations")
export class Conversation extends AbstractEntity {
  @Index()
  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @Column()
  userId: string;

  /** Optional — a conversation can be about one application or about nothing. */
  @ManyToOne(() => Application, { onDelete: "CASCADE", nullable: true })
  application: Application | null;

  @Column({ type: "uuid", nullable: true })
  applicationId: string | null;

  @Column({ type: "varchar", length: 150 })
  title: string;

  /** Kept denormalised so the conversation list can sort without a join. */
  @Column({ type: "timestamptz", nullable: true })
  lastMessageAt: Date | null;

  @OneToMany(() => ChatMessage, (message) => message.conversation)
  messages: ChatMessage[];
}
