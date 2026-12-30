"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { CategorySelect } from "@/components/forms/category-select";
import { SelectField } from "@/components/forms/select-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
        onValueChange={(chosen) => {
          setCategoryId(chosen);
          onChange(chosen, taluka);
        }}
      />
      <SelectField
        id="taluka"
        name="taluka"
        label={text.draft.taluka}
        empty={text.common.choose}
        options={lists.talukas.map((name) => ({
          value: name,
          label: policyText(name, language),
        }))}
        value={taluka}
        onValueChange={(chosen) => {
          setTaluka(chosen);
          onChange(categoryId, chosen);
        }}
      />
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
