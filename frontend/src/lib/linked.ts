import type { CaseGroup } from "@hackfusion/shared";

export interface Linked<Item> {
  /** The first of its group in the list, so the most urgent one. */
  first: Item;
  /** Other reports of the same problem in this list. */
  others: Item[];
}

/** One row for every problem. Keeps the order of the list, and loses no item. */
export function byProblem<Item>(items: Item[], groupOf: (item: Item) => CaseGroup | null): Linked<Item>[] {
  const rows: Linked<Item>[] = [];
  const byGroup = new Map<string, Linked<Item>>();
  for (const item of items) {
    const id = groupOf(item)?.id;
    const row = id && byGroup.get(id);
    if (row) {
      row.others.push(item);
      continue;
    }
    const added = { first: item, others: [] };
    rows.push(added);
    if (id) byGroup.set(id, added);
  }
  return rows;
}
