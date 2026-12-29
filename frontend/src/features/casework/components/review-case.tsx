"use client";

import { type CaseDetail, type Category, prioritySchema } from "@hackfusion/shared";
import { ActionDialog } from "@/components/forms/action-dialog";
import { CategorySelect } from "@/components/forms/category-select";
import { NoteField } from "@/components/forms/note-field";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { reviewCase } from "../actions";

/** Releases a case for work, or corrects how it was sorted. */
export function ReviewCase({
  item,
  categories,
  main = false,
}: {
  item: Pick<CaseDetail, "id" | "category" | "priority">;
  categories: Category[];
  /** The case waits for this review. */
  main?: boolean;
}) {
  const { text } = useText();
  const { case: words } = text.staff;
  return (
    <ActionDialog
      label={main ? words.review : words.correct}
      description={words.correctText}
      button={
        main
          ? { size: "lg", className: "w-full" }
          : { variant: "ghost", className: "w-full underline underline-offset-4" }
      }
      onSubmit={(form) =>
        reviewCase(item.id, {
          categoryId: String(form.get("categoryId")) || undefined,
          priority: prioritySchema.safeParse(form.get("priority")).data,
          note: String(form.get("note")),
        })
      }
    >
      <CategorySelect
        label={words.category}
        categories={categories}
        defaultValue={item.category?.id}
        required
      />
      <SelectField
        label={words.priority}
        name="priority"
        defaultValue={item.priority ?? "MEDIUM"}
        options={prioritySchema.options.map((value) => ({
          value,
          label: words.priorities[value],
        }))}
      />
      <NoteField label={words.note} />
    </ActionDialog>
  );
}
