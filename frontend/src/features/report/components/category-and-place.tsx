"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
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
  const groups = Object.entries(
    Object.groupBy(lists.categories, ({ category }) => category),
  );
  return (
    <>
      <Field>
        <FieldLabel htmlFor="category">{text.draft.category}</FieldLabel>
        <NativeSelect
          id="category"
          name="categoryId"
          className="w-full"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value);
            onChange(event.target.value, taluka);
          }}
        >
          <NativeSelectOption value="">{text.common.choose}</NativeSelectOption>
          {groups.map(([group, categories = []]) => (
            <NativeSelectOptGroup key={group} label={policyText(group, language)}>
              {categories.map(({ id, subcategory }) => (
                <NativeSelectOption key={id} value={id}>
                  {policyText(subcategory, language)}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
      </Field>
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
