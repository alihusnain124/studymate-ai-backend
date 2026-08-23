import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RolesGuard } from "../../common/guards/roles.guard";
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UpdateStudentProfileDto } from "./dto/update-student-profile.dto";
import { UpdateMyConsultantProfileDto } from "./dto/update-my-consultant-profile.dto";
import { User, UserRole } from "./entities/user.entity";
import { avatarUploadOptions } from "./utils/avatar-upload.config";
import { UsersService } from "./users.service";

@ApiTags("users")
@ApiBearerAuth()
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "List all users (admin only)" })
  @ApiSuccessResponse(User, { isArray: true, description: "List of users" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  findAll(@Query("role") role?: UserRole) {
    return this.usersService.findAll(role);
  }

  @Get("me/profile")
  @ApiOperation({ summary: "Get the signed-in user with their role profile" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED)
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Post("me/avatar")
  @UseInterceptors(FileInterceptor("avatar", avatarUploadOptions))
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    description: "A PNG or JPEG profile picture, max 5MB",
    schema: {
      type: "object",
      properties: { avatar: { type: "string", format: "binary" } },
    },
  })
  @ApiOperation({ summary: "Upload or replace the signed-in user's profile picture" })
  @ApiSuccessResponse(User, { description: "The updated user" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
  uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    if (!avatar) {
      throw new BadRequestException("No profile picture was uploaded");
    }
    return this.usersService.setAvatar(user.id, `/uploads/avatars/${avatar.filename}`);
  }

  @Patch("me/student-profile")
  @UseGuards(RolesGuard)
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: "Save the student's personal details (onboarding step 1)" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  updateMyStudentProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.usersService.updateStudentProfile(user.id, dto);
  }

  @Patch("me/consultant-profile")
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSULTANT)
  @ApiOperation({ summary: "Save the consultant's personal and practice details (onboarding)" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  updateMyConsultantProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMyConsultantProfileDto,
  ) {
    return this.usersService.updateConsultantProfile(user.id, dto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a user by id (self or admin only)" })
  @ApiSuccessResponse(User, { description: "The requested user" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  findOne(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    if (user.role !== UserRole.ADMIN && user.id !== id) {
      throw new ForbiddenException("You can only view your own account");
    }
    return this.usersService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a user (self or admin only)" })
  @ApiSuccessResponse(User, { description: "The updated user" })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    if (user.role !== UserRole.ADMIN && user.id !== id) {
      throw new ForbiddenException("You can only edit your own account");
    }
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a user (admin only)" })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: "User deleted" })
  @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
