import type { DuplicateMatch, Hotspot, Incident } from "@hackfusion/shared";
import { cache } from "react";
import { read, readOrNull } from "@/lib/api/server";

export const HOTSPOT_STATUSES = ["PROPOSED", "INSPECTION_APPROVED", "DISMISSED"] as const;
export type HotspotStatus = (typeof HOTSPOT_STATUSES)[number];

export function toHotspotStatus(value: unknown): HotspotStatus {
  return HOTSPOT_STATUSES.find((status) => status === value) ?? "PROPOSED";
}

export const listMatches = () => read<DuplicateMatch[]>("/duplicate-matches");
/** Matches that wait for a decision. Both menus show it. */
export const countMatches = cache(async () => (await read<{ count: number }>("/duplicate-matches/count")).count);
export const getIncident = (id: string) => readOrNull<Incident>(`/incidents/${encodeURIComponent(id)}`);
export const listIncidents = () => read<Incident[]>("/incidents");
export const listHotspots = (status: HotspotStatus) =>
  read<Hotspot[]>(`/hotspots?status=${status}`);
