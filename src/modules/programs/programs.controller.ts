import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { UserRole } from "../users/entities/user.entity";
import { CreateProgramDto } from "./dto/create-program.dto";
import { UpdateProgramDto } from "./dto/update-program.dto";
import { Program } from "./entities/program.entity";
import { ProgramsService } from "./programs.service";

@ApiTags("programs")
@Controller("programs")
export class ProgramsController {
  constructor(private readonly programsService: ProgramsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "List programs, optionally filtered by university" })
  @ApiQuery({ name: "universityId", required: false })
  @ApiQuery({ name: "includeInactive", required: false, type: Boolean })
  @ApiSuccessResponse(Program, { isArray: true })
  findAll(
    @Query("universityId") universityId?: string,
    @Query("includeInactive") includeInactive?: string,
  ) {
    return this.programsService.findAll(universityId, includeInactive !== "true");
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "Get a program by id" })
  @ApiSuccessResponse(Program)
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.programsService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Create a program (admin only)" })
  @ApiSuccessResponse(Program, { status: 201 })
  create(@Body() dto: CreateProgramDto) {
    return this.programsService.create(dto);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update a program (admin only)" })
  @ApiSuccessResponse(Program)
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateProgramDto) {
    return this.programsService.update(id, dto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Disable a program (admin only, soft delete)" })
  @ApiSuccessResponse(Program)
  disable(@Param("id", ParseUUIDPipe) id: string) {
    return this.programsService.disable(id);
  }
}
