import type {
  CaseDetail,
  CaseSummary,
  Page,
  PolicyDecision,
  TimelineEntry,
} from "@hackfusion/shared";
import { read, readOrNull } from "@/lib/api/server";

export const FILTERS = ["all", "open", "resolved", "closed", "drafts"] as const;
export type CaseFilter = (typeof FILTERS)[number];

export function toFilter(value: unknown): CaseFilter {
  return FILTERS.find((filter) => filter === value) ?? "all";
}

export function listCases(filter: CaseFilter, cursor?: string, limit = 20) {
  const query = new URLSearchParams({ filter, limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return read<Page<CaseSummary>>(`/grievances?${query}`);
}

export const getCase = (id: string) =>
  readOrNull<CaseDetail>(`/grievances/${encodeURIComponent(id)}`);

export const getTimeline = (id: string) =>
  read<TimelineEntry[]>(`/grievances/${encodeURIComponent(id)}/timeline`);

/** All questions of the case's category, so given answers can be shown with their prompt. */
export async function getQuestions({ category, taluka }: CaseDetail) {
  if (!category || !taluka) return [];
  const query = new URLSearchParams({ categoryId: category.id, taluka });
  const decision = await readOrNull<PolicyDecision>(`/policies/evaluate?${query}`);
  return decision?.questions ?? [];
}
