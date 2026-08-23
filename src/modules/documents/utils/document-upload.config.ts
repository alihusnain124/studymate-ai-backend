import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { join } from "path";
import { BadRequestException } from "@nestjs/common";
import type { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";
import { diskStorage } from "multer";

// PDF and images only — these are the types the Claude review step in a later
// step can actually read, and they cover every checklist item.
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

export const DOCUMENT_MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export const DOCUMENTS_DIRECTORY = join(process.cwd(), "uploads", "documents");

mkdirSync(DOCUMENTS_DIRECTORY, { recursive: true });

export const documentUploadOptions: MulterOptions = {
  storage: diskStorage({
    destination: DOCUMENTS_DIRECTORY,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${ALLOWED_MIME_TYPES[file.mimetype]}`);
    },
  }),
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      callback(new BadRequestException("Document must be a PDF, PNG, JPEG or WebP file"), false);
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: DOCUMENT_MAX_SIZE_BYTES },
};
