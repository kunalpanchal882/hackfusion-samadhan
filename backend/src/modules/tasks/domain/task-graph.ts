/** True when following `dependsOn` links from some task leads back to it. */
export function hasCycle(dependsOn: Map<string, string[]>): boolean {
  const finished = new Set<string>();
  const visiting = new Set<string>();
  const visit = (id: string): boolean => {
    if (finished.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    const found = (dependsOn.get(id) ?? []).some(visit);
    visiting.delete(id);
    finished.add(id);
    return found;
  };
  return [...dependsOn.keys()].some(visit);
}

/**
 * True when a transfer would return a task to a department that already passed it on without any
 * progress since. Covers A → B → A and longer loops such as A → B → C → A.
 */
export function isHandoffLoop(
  toDepartmentId: string,
  progressVersion: number,
  earlier: { fromDepartmentId: string; progressVersion: number }[],
): boolean {
  return earlier.some(
    (transfer) =>
      transfer.fromDepartmentId === toDepartmentId &&
      transfer.progressVersion === progressVersion,
  );
}
