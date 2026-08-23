import { randomUUID } from "crypto";
import { join } from "path";
import { BadRequestException } from "@nestjs/common";
import type { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";
import { diskStorage } from "multer";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
};

export const AVATAR_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const avatarUploadOptions: MulterOptions = {
  storage: diskStorage({
    destination: join(process.cwd(), "uploads", "avatars"),
    filename: (_req, file, callback) => {
      const extension = ALLOWED_MIME_TYPES[file.mimetype];
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      callback(new BadRequestException("Profile picture must be a PNG or JPEG image"), false);
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: AVATAR_MAX_SIZE_BYTES },
};
