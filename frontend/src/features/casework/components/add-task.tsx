"use client";

import type { Category } from "@hackfusion/shared";
import { ActionDialog } from "@/components/forms/action-dialog";
import { CategorySelect } from "@/components/forms/category-select";
import { CheckboxRow } from "@/components/forms/checkbox-row";
import type { Option } from "@/components/forms/select-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useText } from "@/lib/i18n/text-provider";
import { addTasks } from "../actions";

/** Brings another department in. The category decides which one, and by when. */
export function AddTask({
  caseId,
  categories,
  existing,
}: {
  caseId: string;
  categories: Category[];
  /** Tasks the new one can wait for. */
  existing: Option[];
}) {
  const { text } = useText();
  const { task: words, case: caseWords } = text.staff;
  return (
    <ActionDialog
      label={words.add}
      description={words.addText}
      button={{ variant: "outline", size: "compact" }}
      onSubmit={(form) =>
        addTasks(caseId, {
          tasks: [
            {
              categoryId: String(form.get("categoryId")),
              title: String(form.get("title")),
              required: form.has("required"),
              dependsOn: form.getAll("dependsOn").map(String),
            },
          ],
        })
      }
    >
      <CategorySelect label={caseWords.category} categories={categories} required />
      <Field>
        <FieldLabel htmlFor="task-title">{words.name}</FieldLabel>
        <Input id="task-title" name="title" required minLength={3} maxLength={160} />
      </Field>
      {existing.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{words.after}</legend>
          {existing.map(({ value, label }) => (
            <CheckboxRow key={value} name="dependsOn" value={value} label={label} />
          ))}
        </fieldset>
      )}
      <CheckboxRow name="required" label={words.required} defaultChecked />
    </ActionDialog>
  );
}
