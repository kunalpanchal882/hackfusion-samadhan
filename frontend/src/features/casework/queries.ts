import type {
  AiReview,
  CaseTasks,
  Category,
  Department,
  DepartmentTask,
  EvidenceReview,
  OfficerWorkload,
  Page,
  SeniorOfficerOverview,
} from "@hackfusion/shared";
import { cache } from "react";
import { read, readOrNull } from "@/lib/api/server";

/** Open tasks, the most urgent first. The API limits them to what this person works on. */
export const listTasks = cache(
  async () => (await read<Page<DepartmentTask>>("/tasks?limit=100")).items,
);

export const getSeniorOverview = () =>
  read<SeniorOfficerOverview>("/senior-officer/overview");

/** For supervisors and senior officers. */
export const getWorkload = cache(() => read<OfficerWorkload[]>("/reports/workload"));

export const getDepartments = cache(() => read<Department[]>("/departments"));
export const getCategories = cache(() => read<Category[]>("/categories"));
export const getTalukas = () => read<string[]>("/talukas");

const caseUrl = (id: string, part: string) =>
  `/grievances/${encodeURIComponent(id)}/${part}`;

export const getCaseTasks = (id: string) => read<CaseTasks>(caseUrl(id, "tasks"));
export const getAiReview = (id: string) =>
  readOrNull<AiReview>(caseUrl(id, "ai-review"));
export const getEvidenceReviews = (id: string) =>
  read<EvidenceReview[]>(caseUrl(id, "evidence-reviews"));
