import type { GroupFinished, Hotspot } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

interface Pair {
  sourceId: string;
  candidateId: string;
}

export const confirmMatch = (pair: Pair) =>
  request<unknown>("/duplicate-matches/confirm", { method: "POST", body: pair });

export const dismissMatch = (pair: Pair) =>
  request<unknown>("/duplicate-matches/dismiss", { method: "POST", body: pair });

export const finishGroup = (incidentId: string, description: string) =>
  request<GroupFinished>(`/incidents/${incidentId}/finish`, { method: "POST", body: { description } });

export const unlinkReport = (incidentId: string, caseId: string) =>
  request<unknown>(`/incidents/${incidentId}/reports/${caseId}`, { method: "DELETE" });

export const decideHotspot = (id: string, approve: boolean, note: string) =>
  request<Hotspot>(`/hotspots/${id}/decide`, { method: "POST", body: { approve, note } });

export const scanHotspots = () =>
  request<{ proposed: number }>("/hotspots/scan", { method: "POST" });
