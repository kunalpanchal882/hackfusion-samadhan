"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { CategorySelect } from "@/components/forms/category-select";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import type { FormLists } from "../queries";

export function CategoryAndPlace({
  draft,
  lists,
  onChange,
}: {
  draft: CaseDetail | null;
  lists: FormLists;
  onChange: (categoryId: string, taluka: string) => void;
}) {
  const { text, language } = useText();
  const [categoryId, setCategoryId] = useState(draft?.category?.id ?? "");
  const [taluka, setTaluka] = useState(draft?.taluka ?? "");
  return (
    <>
      <CategorySelect
        id="category"
        label={text.draft.category}
        categories={lists.categories}
        value={categoryId}
        onChange={(event) => {
          setCategoryId(event.target.value);
          onChange(event.target.value, taluka);
        }}
      />
      <Field>
        <FieldLabel htmlFor="taluka">{text.draft.taluka}</FieldLabel>
        <NativeSelect
          id="taluka"
          name="taluka"
          className="w-full"
          value={taluka}
          onChange={(event) => {
            setTaluka(event.target.value);
            onChange(categoryId, event.target.value);
          }}
        >
          <NativeSelectOption value="">{text.common.choose}</NativeSelectOption>
          {lists.talukas.map((name) => (
            <NativeSelectOption key={name} value={name}>
              {policyText(name, language)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field>
        <FieldLabel htmlFor="locality">{text.draft.locality}</FieldLabel>
        <Input
          id="locality"
          name="locality"
          maxLength={120}
          defaultValue={draft?.locality ?? ""}
        />
      </Field>
    </>
  );
}
