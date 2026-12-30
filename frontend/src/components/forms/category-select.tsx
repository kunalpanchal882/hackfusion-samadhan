"use client";

import type { Category } from "@hackfusion/shared";
import type { ChoiceProps } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";

/** Every kind of problem in the active policy, by group. */
export function CategorySelect({
  categories,
  ...props
}: Omit<ChoiceProps, "aria-label" | "name" | "options" | "empty"> & {
  label: string;
  categories: Category[];
}) {
  const { text, language } = useText();
  const groups = Object.entries(Object.groupBy(categories, ({ category }) => category));
  return (
    <SelectField
      name="categoryId"
      empty={text.common.choose}
      options={groups.map(([group, items = []]) => ({
        label: policyText(group, language),
        options: items.map(({ id, subcategory }) => ({
          value: id,
          label: policyText(subcategory, language),
        })),
      }))}
      {...props}
    />
  );
}
