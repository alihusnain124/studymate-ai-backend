import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Invitation } from "./entities/invitation.entity";
import { ConsultantProfile } from "../users/entities/consultant-profile.entity";
import { UsersModule } from "../users/users.module";
import { MailModule } from "../mail/mail.module";
import { InvitationsController } from "./invitations.controller";
import { InvitationsService } from "./invitations.service";

@Module({
  imports: [TypeOrmModule.forFeature([Invitation, ConsultantProfile]), UsersModule, MailModule],
  controllers: [InvitationsController],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule {}
