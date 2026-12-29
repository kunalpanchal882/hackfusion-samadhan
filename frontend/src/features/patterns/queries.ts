import type { DuplicateMatch, Hotspot, Incident } from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export const HOTSPOT_STATUSES = ["PROPOSED", "INSPECTION_APPROVED", "DISMISSED"] as const;
export type HotspotStatus = (typeof HOTSPOT_STATUSES)[number];

export function toHotspotStatus(value: unknown): HotspotStatus {
  return HOTSPOT_STATUSES.find((status) => status === value) ?? "PROPOSED";
}

export const listMatches = () => read<DuplicateMatch[]>("/duplicate-matches");
export const listIncidents = () => read<Incident[]>("/incidents");
export const listHotspots = (status: HotspotStatus) =>
  read<Hotspot[]>(`/hotspots?status=${status}`);
