/** A cancelled prerequisite no longer blocks anyone. */
export const waitingOn = (task: {
  dependsOn: { dependsOn: { id: string; title: string; status: string } }[];
}) =>
  task.dependsOn
    .map((link) => link.dependsOn)
    .filter(({ status }) => status === 'PENDING' || status === 'IN_PROGRESS')
    .map(({ id, title }) => ({ id, title }));

export const isSettled = (task: { required: boolean; status: string }) =>
  !task.required || task.status === 'COMPLETED' || task.status === 'CANCELLED';

/** Maps task IDs and refs to IDs. Returns the first unknown name instead when there is one. */
export function resolveIds(
  names: string[],
  ids: Map<string, string>,
): { ids: string[]; unknown: string | null } {
  const unique = [...new Set(names)];
  return {
    ids: unique.flatMap((name) => ids.get(name) ?? []),
    unknown: unique.find((name) => !ids.has(name)) ?? null,
  };
}
