import { DegreeLevel } from "../../applications/entities/application.enums";
import { DocumentType } from "../entities/document.enums";

export interface ChecklistSpec {
  type: DocumentType;
  label: string;
  description: string;
  /** "all" = required at every degree level; an array = required only at those. */
  requiredFor: DegreeLevel[] | "all";
}

export const DOCUMENT_CHECKLIST: ChecklistSpec[] = [
  {
    type: DocumentType.PASSPORT,
    label: "Passport",
    description: "Photo page of a passport valid for at least six months past your intake.",
    requiredFor: "all",
  },
  {
    type: DocumentType.ACADEMIC_TRANSCRIPT,
    label: "Academic transcript",
    description: "Official marksheets or transcripts for your most recent qualification.",
    requiredFor: "all",
  },
  {
    type: DocumentType.DEGREE_CERTIFICATE,
    label: "Degree certificate",
    description: "Certificate for the degree that qualifies you for this program.",
    requiredFor: [DegreeLevel.MASTERS, DegreeLevel.PHD],
  },
  {
    type: DocumentType.ENGLISH_TEST,
    label: "English test score",
    description: "IELTS, TOEFL, PTE or equivalent score report.",
    requiredFor: "all",
  },
  {
    type: DocumentType.STATEMENT_OF_PURPOSE,
    label: "Statement of purpose",
    description: "Your personal statement explaining why this program and this country.",
    requiredFor: "all",
  },
  {
    type: DocumentType.RECOMMENDATION_LETTER,
    label: "Recommendation letter",
    description: "Reference letter from a professor or employer. Upload one file per referee.",
    requiredFor: [DegreeLevel.MASTERS, DegreeLevel.PHD],
  },
  {
    type: DocumentType.CV,
    label: "CV / résumé",
    description: "Academic or professional CV.",
    requiredFor: [DegreeLevel.MASTERS, DegreeLevel.PHD],
  },
  {
    type: DocumentType.FINANCIAL_PROOF,
    label: "Proof of funds",
    description: "Bank statement or sponsor letter covering tuition and living costs.",
    requiredFor: "all",
  },
  {
    type: DocumentType.PASSPORT_PHOTO,
    label: "Passport photo",
    description: "Recent passport-size photograph on a plain background.",
    requiredFor: [],
  },
  {
    type: DocumentType.OTHER,
    label: "Other",
    description: "Anything else your consultant asked for.",
    requiredFor: [],
  },
];

export function isRequiredFor(spec: ChecklistSpec, degreeLevel: DegreeLevel): boolean {
  return spec.requiredFor === "all" || spec.requiredFor.includes(degreeLevel);
}
