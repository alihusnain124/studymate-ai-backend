import { unlink } from "fs/promises";
import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { Request } from "express";
import { Observable, catchError, throwError } from "rxjs";

/**
 * Multer writes the file to disk before validation pipes or the service ever
 * run, so any rejected upload (bad `type`, no access to the application) would
 * otherwise leave an orphan file behind. Must be registered *after*
 * FileInterceptor so the failure passes back through it.
 */
@Injectable()
export class CleanupUploadOnErrorInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CleanupUploadOnErrorInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      catchError((error: unknown) => {
        const file = context.switchToHttp().getRequest<Request>().file;
        if (file?.path) {
          void unlink(file.path).catch((unlinkError) => {
            this.logger.warn(`Could not clean up ${file.path}: ${String(unlinkError)}`);
          });
        }
        return throwError(() => error);
      }),
    );
  }
}
