import { ApplicationStatus, DegreeLevel, IntakeTerm } from "./application.enums";

export const DEGREE_LEVEL_LABELS: Record<DegreeLevel, string> = {
  [DegreeLevel.BACHELORS]: "Bachelor's",
  [DegreeLevel.MASTERS]: "Master's",
  [DegreeLevel.PHD]: "PhD",
  [DegreeLevel.DIPLOMA]: "Diploma",
};

export const INTAKE_TERM_LABELS: Record<IntakeTerm, string> = {
  [IntakeTerm.SPRING]: "Spring",
  [IntakeTerm.SUMMER]: "Summer",
  [IntakeTerm.FALL]: "Fall",
  [IntakeTerm.WINTER]: "Winter",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  [ApplicationStatus.DRAFT]: "Draft",
  [ApplicationStatus.IN_PROGRESS]: "In progress",
  [ApplicationStatus.DOCUMENT_REVIEW]: "Document review",
  [ApplicationStatus.READY]: "Ready",
  [ApplicationStatus.SUBMITTED]: "Submitted",
  [ApplicationStatus.COMPLETED]: "Completed",
};
