"use client";

import type { CaseDetail, Category } from "@hackfusion/shared";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { publishUpdate, resolveCase } from "../actions";
import { ReviewCase } from "./review-case";

/** The one next step of a case in the accent colour, with the rest below it. */
export function CaseActions({
  item,
  categories,
  tasksDone,
}: {
  item: Pick<CaseDetail, "id" | "status" | "category" | "priority">;
  categories: Category[];
  /** Every required task is finished. */
  tasksDone: boolean;
}) {
  const { text } = useText();
  const { case: words } = text.staff;
  const reviewFirst = item.status === "HUMAN_REVIEW";
  return (
    <div className="grid gap-3">
      {reviewFirst && <p className="text-sm">{words.reviewFirst}</p>}
      {reviewFirst && <ReviewCase item={item} categories={categories} main />}
      {!reviewFirst && !tasksDone && <p className="text-sm">{words.finishTasks}</p>}
      {!reviewFirst && tasksDone && (
        <ActionDialog
          label={words.resolve}
          description={words.resolveText}
          button={{ size: "lg", className: "w-full" }}
          onSubmit={(form) => resolveCase(item.id, String(form.get("note")))}
        >
          <NoteField label={words.whatFixed} minLength={10} maxLength={2000} />
        </ActionDialog>
      )}
      <ActionDialog
        label={words.update}
        description={words.updateText}
        button={{ variant: "outline", className: "w-full" }}
        onSubmit={(form) => publishUpdate(item.id, String(form.get("note")))}
      >
        <NoteField label={words.message} maxLength={1000} />
      </ActionDialog>
      {!reviewFirst && <ReviewCase item={item} categories={categories} />}
    </div>
  );
}
