"use client";

import { useRouter } from "next/navigation";
import { SelectField } from "@/components/forms/select-field";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import type { CaseFilter } from "../queries";

export function TalukaFilter({
  talukas,
  taluka = "",
  filter,
}: {
  talukas: string[];
  taluka?: string;
  filter: CaseFilter;
}) {
  const { text, language } = useText();
  const router = useRouter();
  return (
    <SelectField
      label={text.staff.case.taluka}
      empty={text.staff.case.anyTaluka}
      value={taluka}
      options={talukas.map((value) => ({ value, label: policyText(value, language) }))}
      onChange={({ target }) => {
        const query = new URLSearchParams({ filter });
        if (target.value) query.set("taluka", target.value);
        router.push(`/work/cases?${query}`);
      }}
    />
  );
}
