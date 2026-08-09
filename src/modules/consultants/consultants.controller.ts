import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { UserRole } from "../users/entities/user.entity";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { ConsultantsService } from "./consultants.service";
import { UpdateConsultantProfileDto } from "./dto/update-consultant-profile.dto";

@ApiTags("consultants")
@ApiBearerAuth()
@Controller("consultants")
export class ConsultantsController {
  constructor(private readonly consultantsService: ConsultantsService) {}

  @Get()
  @ApiOperation({ summary: "List consultants available for students to choose from" })
  @ApiQuery({ name: "q", required: false })
  @ApiQuery({ name: "countryId", required: false })
  @ApiQuery({ name: "includeUnavailable", required: false, type: Boolean })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query("q") q?: string,
    @Query("countryId") countryId?: string,
    @Query("includeUnavailable") includeUnavailable?: string,
  ) {
    return this.consultantsService.list(user, {
      q,
      countryId,
      includeUnavailable: includeUnavailable === "true",
    });
  }

  @Get("me/students")
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSULTANT)
  @ApiOperation({ summary: "List students derived from this consultant's assigned applications" })
  myStudents(@CurrentUser() user: AuthenticatedUser) {
    return this.consultantsService.myStudents(user);
  }

  @Patch(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update a consultant's profile (admin only)" })
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateConsultantProfileDto) {
    return this.consultantsService.update(id, dto);
  }
}
