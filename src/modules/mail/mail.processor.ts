import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { MailService } from "./mail.service";
import { MailJobData } from "./mail-queue.service";

@Processor("mail")
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<MailJobData>): Promise<void> {
    const { to, subject, html } = job.data;
    await this.mailService.send(to, subject, html);
    this.logger.log(`Sent "${subject}" to ${to} (job ${job.id})`);
  }
}
