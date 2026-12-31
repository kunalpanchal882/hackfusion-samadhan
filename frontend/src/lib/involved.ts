import type { CaseSummary } from "@hackfusion/shared";

/** Every department on a case, the lead first. The lead stays the lead even without a task of its own. */
export function involvedDepartments({ department, departments }: Pick<CaseSummary, "department" | "departments">) {
  const others = departments.filter(({ id }) => id !== department?.id);
  return [...(department ? [department] : []), ...others].map(({ id, name }) => ({ id, name }));
}
