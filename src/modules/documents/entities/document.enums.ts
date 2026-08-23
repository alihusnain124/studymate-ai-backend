export enum DocumentType {
  PASSPORT = "passport",
  ACADEMIC_TRANSCRIPT = "academic_transcript",
  DEGREE_CERTIFICATE = "degree_certificate",
  ENGLISH_TEST = "english_test",
  STATEMENT_OF_PURPOSE = "statement_of_purpose",
  RECOMMENDATION_LETTER = "recommendation_letter",
  CV = "cv",
  FINANCIAL_PROOF = "financial_proof",
  PASSPORT_PHOTO = "passport_photo",
  OTHER = "other",
}

export enum DocumentStatus {
  UPLOADED = "uploaded",
  UNDER_REVIEW = "under_review",
  APPROVED = "approved",
  REJECTED = "rejected",
}

/**
 * Lifecycle of the automated Claude review attached to a document. Populated
 * in a later step — every freshly uploaded document starts as PENDING.
 */
export enum AiReviewStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  COMPLETED = "completed",
  FAILED = "failed",
  SKIPPED = "skipped",
}
