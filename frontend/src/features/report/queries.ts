import type { Category, CurrentConversation, OpenConversation } from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export interface FormLists {
  categories: Category[];
  talukas: string[];
}

/** Without an ID: the latest unfinished one. */
export const getConversation = (which: OpenConversation = {}) =>
  read<CurrentConversation>(`/conversations/current?${new URLSearchParams(which)}`);

export async function getFormLists(): Promise<FormLists> {
  const [categories, talukas] = await Promise.all([
    read<Category[]>("/categories"),
    read<string[]>("/talukas"),
  ]);
  return { categories, talukas };
}
