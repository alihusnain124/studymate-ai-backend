import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

/**
 * Thin wrapper around the SMTP transporter. Only the MailProcessor calls
 * this directly — everything else enqueues through MailQueueService so
 * sending happens in a background worker, not on the request thread.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>("mail.host");
    const user = this.configService.get<string>("mail.user");
    const password = this.configService.get<string>("mail.password");
    this.from = this.configService.get<string>("mail.from") as string;

    if (host && user && password) {
      this.transporter = nodemailer.createTransport({
        host,
        port: this.configService.get<number>("mail.port"),
        secure: this.configService.get<number>("mail.port") === 465,
        auth: { user, pass: password },
      });
    } else {
      // No SMTP configured — fall back to logging the email so verification,
      // reset, and OTP flows are still testable in dev. Set
      // SMTP_HOST/USER/PASSWORD to send real mail.
      this.transporter = null;
    }
  }

  async send(to: string, subject: string, html: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(
        `SMTP not configured — logging email instead of sending.\nTo: ${to}\nSubject: ${subject}\n${html}`,
      );
      return;
    }

    await this.transporter.sendMail({ from: this.from, to, subject, html });
  }
}
