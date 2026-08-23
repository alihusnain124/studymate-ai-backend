import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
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
import { ApiErrorResponses, ApiSuccessResponse } from "../../common/swagger/api-response.decorator";
import { AuthenticatedUser } from "../auth/types/authenticated-user.type";
import { DocumentsService } from "./documents.service";
import { ChecklistDto } from "./dto/checklist-response.dto";
import { UpdateDocumentStatusDto } from "./dto/update-document-status.dto";
import { UploadDocumentDto } from "./dto/upload-document.dto";
import { ApplicationDocument } from "./entities/application-document.entity";
import { DocumentType } from "./entities/document.enums";
import { CleanupUploadOnErrorInterceptor } from "./utils/cleanup-upload.interceptor";

@ApiTags("documents")
@ApiBearerAuth()
@Controller("applications/:applicationId/documents")
export class ApplicationDocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @UseInterceptors(FileInterceptor("file"), CleanupUploadOnErrorInterceptor)
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    description: "A PDF, PNG, JPEG or WebP file up to 10MB, plus its checklist slot",
    schema: {
      type: "object",
      required: ["file", "type"],
      properties: {
        file: { type: "string", format: "binary" },
        type: { type: "string", enum: Object.values(DocumentType) },
      },
    },
  })
  @ApiOperation({ summary: "Upload a document to an application" })
  @ApiSuccessResponse(ApplicationDocument, { status: HttpStatus.CREATED })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  upload(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UploadDocumentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException("A document file is required");
    }
    return this.documentsService.upload(applicationId, user, dto, file);
  }

  @Get()
  @ApiOperation({ summary: "List the documents uploaded to an application" })
  @ApiSuccessResponse(ApplicationDocument, { isArray: true })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  findAll(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.findAllForApplication(applicationId, user);
  }

  @Get("checklist")
  @ApiOperation({ summary: "Document checklist and readiness for an application" })
  @ApiSuccessResponse(ChecklistDto)
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  checklist(
    @Param("applicationId", ParseUUIDPipe) applicationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.getChecklist(applicationId, user);
  }
}

@ApiTags("documents")
@ApiBearerAuth()
@Controller("documents")
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Patch(":id/status")
  @ApiOperation({ summary: "Approve or reject a document (assigned consultant or admin)" })
  @ApiSuccessResponse(ApplicationDocument)
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDocumentStatusDto,
  ) {
    return this.documentsService.updateStatus(id, user, dto);
  }

  @Post(":id/review")
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Queue a fresh AI review of a document" })
  @ApiSuccessResponse(ApplicationDocument, { status: HttpStatus.ACCEPTED })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  requestReview(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.requestReview(id, user);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a document you uploaded" })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: "Document deleted" })
  @ApiErrorResponses(HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
  remove(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.remove(id, user);
  }
}
