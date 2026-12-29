"use client";

import type { Category } from "@hackfusion/shared";
import { type ComponentProps, useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";

/** Every kind of problem in the active policy, by group. */
export function CategorySelect({
  label,
  categories,
  ...props
}: Omit<ComponentProps<typeof NativeSelect>, "size" | "className"> & {
  label: string;
  categories: Category[];
}) {
  const { text, language } = useText();
  const id = useId();
  const groups = Object.entries(Object.groupBy(categories, ({ category }) => category));
  return (
    <Field>
      <FieldLabel htmlFor={props.id ?? id}>{label}</FieldLabel>
      <NativeSelect id={id} name="categoryId" className="w-full" {...props}>
        <NativeSelectOption value="">{text.common.choose}</NativeSelectOption>
        {groups.map(([group, items = []]) => (
          <NativeSelectOptGroup key={group} label={policyText(group, language)}>
            {items.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {policyText(item.subcategory, language)}
              </NativeSelectOption>
            ))}
          </NativeSelectOptGroup>
        ))}
      </NativeSelect>
    </Field>
  );
}
