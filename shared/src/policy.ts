import { z } from "zod";

export const policyFilesSchema = z.strictObject({
  "department_directory.csv": z.string().min(1),
  "grievance_category_master.csv": z.string().min(1),
  "local_rules.csv": z.string().min(1),
  "fields.csv": z.string().min(1),
});
export type PolicyFiles = z.infer<typeof policyFilesSchema>;
export type PolicyFileName = keyof PolicyFiles;

export const importPolicySchema = z.object({
  version: z.string().regex(/^V[1-9]\d{0,3}$/, "Use a version such as V2"),
  files: policyFilesSchema,
});
export type ImportPolicyInput = z.infer<typeof importPolicySchema>;

/** Versions whose files come with the project. V1 is there from the start. */
export const SUPPLIED_VERSIONS = ["V2", "V3", "V4"] as const;
export const suppliedVersionSchema = z.enum(SUPPLIED_VERSIONS);
export type SuppliedVersion = z.infer<typeof suppliedVersionSchema>;

/** Supplied V3 files with one mistake each, to show that a bad update changes nothing. */
export const BROKEN_V3 = [
  "duplicate_id",
  "unknown_department",
  "unknown_field",
  "unsafe_closure",
] as const;
export const brokenPolicySchema = z.enum(BROKEN_V3);
export type BrokenPolicy = z.infer<typeof brokenPolicySchema>;

export interface PolicyProblem {
  file: PolicyFileName | null;
  /** Line in the file, counting the header as line 1. */
  row: number | null;
  id: string | null;
  column: string | null;
  message: string;
}

export interface PolicyImportSummary {
  categories: number;
  localRules: number;
  fields: number;
  casesReviewed: number;
  casesChanged: number;
  tasksMoved: number;
  detailsRequested: number;
}

export interface PolicyImportResult {
  version: string;
  status: "ACTIVATED" | "UNCHANGED";
  summary: PolicyImportSummary | null;
}

export interface IntakeQuestion {
  fieldId: string;
  prompt: string;
  type: "TEXT" | "INTEGER" | "BOOLEAN" | "ENUM";
  min: number | null;
  max: number | null;
  options: string[];
}

export const evaluatePolicySchema = z.object({
  categoryId: z.string().min(1),
  taluka: z.string().min(1),
  /** YYYY-MM-DD in India time. Defaults to today. */
  submittedOn: z.iso.date().optional(),
});
export type EvaluatePolicyQuery = z.infer<typeof evaluatePolicySchema>;

export interface PolicyDecision {
  version: string;
  departmentId: string;
  departmentName: string;
  slaDays: number;
  dueOn: string;
  reviewRequired: boolean;
  identityProtected: boolean;
  usedLocalRule: boolean;
  evidenceMode: "BEFORE_AFTER" | "OFFICER_NOTE" | null;
  supervisorHours: number;
  seniorOfficerHours: number;
  questions: IntakeQuestion[];
}

/** Every version and every attempt to import one, newest first. */
export interface PolicyLog {
  versions: { id: string; status: string; activatedAt: string | null }[];
  imports: {
    id: string;
    versionId: string;
    status: "ACTIVATED" | "UNCHANGED" | "REJECTED";
    errors: PolicyProblem[];
    summary: PolicyImportSummary | null;
    createdAt: string;
    importedBy: { id: string; name: string | null } | null;
  }[];
}
