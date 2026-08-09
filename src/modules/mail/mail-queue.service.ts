import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import {
  consultantInvitationEmailTemplate,
  loginOtpEmailTemplate,
  passwordResetEmailTemplate,
  verificationEmailTemplate,
} from "./templates";

export interface MailJobData {
  to: string;
  subject: string;
  html: string;
}

const JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: "exponential" as const, delay: 5000 },
  removeOnComplete: 100,
  removeOnFail: 500,
};

@Injectable()
export class MailQueueService {
  constructor(@InjectQueue("mail") private readonly mailQueue: Queue<MailJobData>) {}

  private enqueue(data: MailJobData) {
    return this.mailQueue.add("send", data, JOB_OPTIONS);
  }

  enqueueVerificationEmail(to: string, link: string) {
    return this.enqueue({
      to,
      subject: "Verify your StudyMate AI account",
      html: verificationEmailTemplate(link),
    });
  }

  enqueuePasswordResetEmail(to: string, link: string) {
    return this.enqueue({
      to,
      subject: "Reset your StudyMate AI password",
      html: passwordResetEmailTemplate(link),
    });
  }

  enqueueLoginOtpEmail(to: string, code: string) {
    return this.enqueue({
      to,
      subject: `${code} is your StudyMate AI login code`,
      html: loginOtpEmailTemplate(code),
    });
  }

  enqueueConsultantInvitationEmail(to: string, consultantName: string, link: string) {
    return this.enqueue({
      to,
      subject: `${consultantName} invited you to StudyMate AI`,
      html: consultantInvitationEmailTemplate(consultantName, link),
    });
  }
}
