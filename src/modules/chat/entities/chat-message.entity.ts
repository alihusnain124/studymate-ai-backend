import { Column, Entity, Index, ManyToOne } from "typeorm";
import { AbstractEntity } from "../../../common/entities/abstract.entity";
import { ChatRole } from "./chat.enums";
import { Conversation } from "./conversation.entity";

export { ChatRole };

@Entity("chat_messages")
export class ChatMessage extends AbstractEntity {
  @Index()
  @ManyToOne(() => Conversation, (conversation) => conversation.messages, {
    onDelete: "CASCADE",
  })
  conversation: Conversation;

  @Column()
  conversationId: string;

  @Column({ type: "enum", enum: ChatRole })
  role: ChatRole;

  @Column({ type: "text" })
  content: string;
}
