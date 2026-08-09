import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { UserRole } from "../users/entities/user.entity";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { ApplicationsService } from "./applications.service";
import { CreateApplicationDto } from "./dto/create-application.dto";
import { UpdateApplicationDto } from "./dto/update-application.dto";
import { AssignConsultantDto } from "./dto/assign-consultant.dto";
import { Application } from "./entities/application.entity";

@ApiTags("applications")
@ApiBearerAuth()
@Controller("applications")
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: "Create an application (students only)" })
  @ApiSuccessResponse(Application, { status: HttpStatus.CREATED })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateApplicationDto) {
    return this.applicationsService.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: "List applications visible to the current user" })
  @ApiSuccessResponse(Application, { isArray: true })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.findAllForUser(user);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get an application by id" })
  @ApiSuccessResponse(Application)
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  findOne(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.applicationsService.findOne(id, user);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an application" })
  @ApiSuccessResponse(Application)
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.applicationsService.update(id, user, dto);
  }

  @Patch(":id/consultant")
  @UseGuards(RolesGuard)
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  @ApiOperation({ summary: "Assign, reassign, or unassign the consultant on an application" })
  @ApiSuccessResponse(Application)
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  assignConsultant(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AssignConsultantDto,
  ) {
    return this.applicationsService.assignConsultant(id, user, dto);
  }
}
