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
import { CountriesService } from "./countries.service";
import { CreateCountryDto } from "./dto/create-country.dto";
import { UpdateCountryDto } from "./dto/update-country.dto";
import { Country } from "./entities/country.entity";

@ApiTags("countries")
@Controller("countries")
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "List countries" })
  @ApiQuery({ name: "includeInactive", required: false, type: Boolean })
  @ApiSuccessResponse(Country, { isArray: true })
  findAll(@Query("includeInactive") includeInactive?: string) {
    return this.countriesService.findAll(includeInactive !== "true");
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "Get a country by id" })
  @ApiSuccessResponse(Country)
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.countriesService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Create a country (admin only)" })
  @ApiSuccessResponse(Country, { status: 201 })
  create(@Body() dto: CreateCountryDto) {
    return this.countriesService.create(dto);
  }

  @Patch(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update a country (admin only)" })
  @ApiSuccessResponse(Country)
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateCountryDto) {
    return this.countriesService.update(id, dto);
  }

  @Delete(":id")
  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Disable a country (admin only, soft delete)" })
  @ApiSuccessResponse(Country)
  disable(@Param("id", ParseUUIDPipe) id: string) {
    return this.countriesService.disable(id);
  }
}
