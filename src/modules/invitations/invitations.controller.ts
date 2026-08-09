import { Body, Controller, Get, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { UserRole } from "../users/entities/user.entity";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { CreateInvitationDto } from "./dto/create-invitation.dto";
import { Invitation } from "./entities/invitation.entity";
import { InvitationsService } from "./invitations.service";

@ApiTags("invitations")
@Controller("invitations")
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSULTANT)
  @ApiOperation({ summary: "Invite a student by email (consultant only)" })
  @ApiSuccessResponse(Invitation, { status: HttpStatus.CREATED })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateInvitationDto) {
    return this.invitationsService.create(user, dto);
  }

  @Public()
  @Get(":token")
  @ApiOperation({ summary: "Look up an invitation by its token" })
  @ApiErrorResponses(HttpStatus.NOT_FOUND)
  getByToken(@Param("token") token: string) {
    return this.invitationsService.getByToken(token);
  }

  @Post(":token/accept")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: "Accept an invitation as a logged-in student" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  accept(@Param("token") token: string, @CurrentUser() user: AuthenticatedUser) {
    return this.invitationsService.acceptByStudent(token, user);
  }
}
