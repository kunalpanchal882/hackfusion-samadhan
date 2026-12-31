import { cache } from "react";
import type { CasePlan, PlanToAnswer } from "@hackfusion/shared";
import { read, readOrNull } from "@/lib/api/server";

/** Null while one department works alone. */
export const getPlan = cache((caseId: string) =>
  readOrNull<CasePlan>(`/grievances/${encodeURIComponent(caseId)}/plan`),
);

/** Cases whose order of work waits for this supervisor. */
export const listPlans = cache(() => read<PlanToAnswer[]>("/plans"));
