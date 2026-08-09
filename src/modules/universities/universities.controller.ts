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
import { CreateUniversityDto } from "./dto/create-university.dto";
import { UpdateUniversityDto } from "./dto/update-university.dto";
import { University } from "./entities/university.entity";
import { UniversitiesService } from "./universities.service";

@ApiTags("universities")
@Controller("universities")
export class UniversitiesController {
  constructor(private readonly universitiesService: UniversitiesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "List universities, optionally filtered by country" })
  @ApiQuery({ name: "countryId", required: false })
  @ApiQuery({ name: "includeInactive", required: false, type: Boolean })
  @ApiSuccessResponse(University, { isArray: true })
  findAll(@Query("countryId") countryId?: string, @Query("includeInactive") includeInactive?: string) {
    return this.universitiesService.findAll(countryId, includeInactive !== "true");
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "Get a university by id" })
  @ApiSuccessResponse(University)
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.universitiesService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Create a university (admin only)" })
  @ApiSuccessResponse(University, { status: 201 })
  create(@Body() dto: CreateUniversityDto) {
    return this.universitiesService.create(dto);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update a university (admin only)" })
  @ApiSuccessResponse(University)
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateUniversityDto) {
    return this.universitiesService.update(id, dto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Disable a university (admin only, soft delete)" })
  @ApiSuccessResponse(University)
  disable(@Param("id", ParseUUIDPipe) id: string) {
    return this.universitiesService.disable(id);
  }
}
