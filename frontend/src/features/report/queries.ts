import type { Category, CurrentConversation } from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export interface FormLists {
  categories: Category[];
  talukas: string[];
}

export const getCurrentConversation = () =>
  read<CurrentConversation>("/conversations/current");

export async function getFormLists(): Promise<FormLists> {
  const [categories, talukas] = await Promise.all([
    read<Category[]>("/categories"),
    read<string[]>("/talukas"),
  ]);
  return { categories, talukas };
}
