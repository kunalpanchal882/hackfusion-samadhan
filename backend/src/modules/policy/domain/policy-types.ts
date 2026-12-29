import type {
  EvidenceMode,
  PolicyFieldType,
  Priority,
} from '../../../generated/prisma/client.js';

export interface DepartmentRow {
  id: string;
  name: string;
  serviceScope: string;
  jurisdictionType: string;
  jurisdictionMapping: string[];
  contactEmailDemo: string | null;
  contactChannel: string | null;
  mockWebhookId: string | null;
}

export interface CategoryRow {
  categoryId: string;
  category: string;
  subcategory: string;
  departmentId: string;
  defaultAssignee: string;
  slaDays: number;
  sensitive: boolean;
  identityHiding: boolean;
  autoResolutionAllowed: boolean;
  defaultPriority: Priority;
  requiredFields: string[];
  evidenceMode: EvidenceMode | null;
  supervisorHours: number;
  seniorOfficerHours: number;
  note: string | null;
}

export interface LocalRuleRow {
  categoryId: string;
  taluka: string;
  departmentId: string;
  slaDays: number;
  requireReview: boolean;
}

export interface FieldRow {
  fieldId: string;
  position: number;
  prompt: string;
  type: PolicyFieldType;
  min: number | null;
  max: number | null;
  options: string[];
}

export interface PolicySnapshot {
  categories: CategoryRow[];
  localRules: LocalRuleRow[];
  fields: FieldRow[];
}

export interface ParsedPolicy extends PolicySnapshot {
  departments: DepartmentRow[];
}
