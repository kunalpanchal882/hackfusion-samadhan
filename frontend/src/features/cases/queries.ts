import type {
  CaseDetail,
  CaseSummary,
  Page,
  PolicyDecision,
  TimelineEntry,
} from "@hackfusion/shared";
import { cache } from "react";
import { read, readOrNull } from "@/lib/api/server";

/** Staff never see drafts, which are private until they are sent. */
export const STAFF_FILTERS = ["all", "open", "resolved", "closed"] as const;
export const FILTERS = [...STAFF_FILTERS, "drafts"] as const;
export type CaseFilter = (typeof FILTERS)[number];

export function toFilter(value: unknown): CaseFilter {
  return FILTERS.find((filter) => filter === value) ?? "all";
}

export function listCases({
  filter,
  taluka,
  search,
  cursor,
  limit = 20,
}: {
  filter: CaseFilter;
  taluka?: string;
  /** Part of a complaint number, a place, a category or the text. */
  search?: string;
  cursor?: string;
  limit?: number;
}) {
  const query = new URLSearchParams({ filter, limit: String(limit) });
  if (taluka) query.set("taluka", taluka);
  if (search) query.set("search", search);
  if (cursor) query.set("cursor", cursor);
  return read<Page<CaseSummary>>(`/grievances?${query}`);
}

// Sidebar and citizen notifications use the same request-scoped results.
export const recentCases = cache(() => listCases({ filter: "all", limit: 8 }));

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
