import type Anthropic from "@anthropic-ai/sdk";
import { DocumentType } from "../entities/document.enums";

/** What a reviewer should be checking for, per checklist slot. */
const TYPE_EXPECTATIONS: Record<DocumentType, string> = {
  [DocumentType.PASSPORT]:
    "A passport photo page: full name, passport number, nationality, date of birth, issue and expiry dates. Flag an expiry inside the next 12 months, a cropped or unreadable page, and any missing machine-readable zone.",
  [DocumentType.ACADEMIC_TRANSCRIPT]:
    "An academic transcript or marksheet: institution name, student name, subjects, grades, and the grading scale. Flag missing pages, missing grading scale, and unofficial or unsigned copies.",
  [DocumentType.DEGREE_CERTIFICATE]:
    "A degree or graduation certificate: awarding institution, degree title, student name, and award date. Flag provisional certificates and missing signatures or seals.",
  [DocumentType.ENGLISH_TEST]:
    "An English proficiency score report (IELTS, TOEFL, PTE, Duolingo): test date, overall score, and per-section scores. Flag reports older than two years and missing section scores.",
  [DocumentType.STATEMENT_OF_PURPOSE]:
    "A statement of purpose: motivation, academic background, why this program and country, and future plans. Flag generic filler, missing program or university specifics, and length far outside 500-1000 words.",
  [DocumentType.RECOMMENDATION_LETTER]:
    "A recommendation letter: referee name, title, institution, relationship to the student, contact details, and a signature or letterhead. Flag anonymous or unsigned letters.",
  [DocumentType.CV]:
    "An academic or professional CV: education, experience, skills, and dates. Flag unexplained gaps and missing contact details.",
  [DocumentType.FINANCIAL_PROOF]:
    "Proof of funds: bank statement or sponsor letter with account holder name, currency, balance, and a recent date. Flag statements older than six months and balances shown without a currency.",
  [DocumentType.PASSPORT_PHOTO]:
    "A passport-size photograph: plain background, face clearly visible, no filters or heavy shadows.",
  [DocumentType.OTHER]:
    "An unspecified supporting document. Describe what it actually is and whether it looks complete and legible.",
};

export const DOCUMENT_REVIEW_SYSTEM_PROMPT = `You review documents students upload to a study-abroad application platform.

You are a first-pass check, not the final decision — a human consultant reviews after you.

Rules:
- Judge only what is visible in the file. Never infer a value that is not shown.
- If the file does not match the slot the student uploaded it under, say so plainly as an error-severity issue.
- If the document is unreadable, cropped, or blank, say that instead of guessing its contents.
- Do not repeat personal data (passport numbers, account numbers, addresses) back in your summary.
- Keep the summary to one or two sentences.`;

export const DOCUMENT_REVIEW_TOOL: {
  name: string;
  description: string;
  input_schema: Anthropic.Tool.InputSchema;
} = {
  name: "record_document_review",
  description: "Record the outcome of reviewing one uploaded application document.",
  input_schema: {
    type: "object",
    properties: {
      matchesExpectedType: {
        type: "boolean",
        description: "Whether the file really is the kind of document it was uploaded as",
      },
      legible: {
        type: "boolean",
        description: "Whether the document is readable end to end",
      },
      summary: {
        type: "string",
        description: "One or two sentences describing the document and its overall state",
      },
      issues: {
        type: "array",
        description: "Problems the student should fix. Empty when the document looks fine.",
        items: {
          type: "object",
          properties: {
            severity: { type: "string", enum: ["info", "warning", "error"] },
            message: {
              type: "string",
              description: "What is wrong and what the student should do about it",
            },
          },
          required: ["severity", "message"],
        },
      },
    },
    required: ["matchesExpectedType", "legible", "summary", "issues"],
  },
};

export function buildReviewPrompt(type: DocumentType, originalName: string): string {
  return [
    `The student uploaded "${originalName}" into the "${type}" slot.`,
    `Expected contents: ${TYPE_EXPECTATIONS[type]}`,
    "Review it and record the result with the record_document_review tool.",
  ].join("\n\n");
}
