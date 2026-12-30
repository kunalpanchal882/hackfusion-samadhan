"use client";

import { formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import type { Counts } from "../map-areas";

export function CountList({ counts }: { counts: Counts }) {
  const { text, language } = useText();
  const { map } = text.staff;
  const { problems, open, overdue, oldestOpenAt, topCategories } = counts;
  return (
    <div className="grid gap-3 text-sm">
      <dl className="grid grid-cols-3 gap-2">
        {[
          { label: map.problems, value: problems },
          { label: map.open, value: open },
          { label: map.overdue, value: overdue, late: overdue > 0 },
        ].map(({ label, value, late }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn("text-xl font-semibold tabular-nums", late && "text-destructive")}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {topCategories.length > 0 && (
        <p>
          <span className="text-muted-foreground">{map.common} </span>
          {topCategories.map((name) => policyText(name, language)).join(", ")}
        </p>
      )}
      {oldestOpenAt && (
        <p>
          <span className="text-muted-foreground">{map.oldest} </span>
          {formatDate(oldestOpenAt, language)}
        </p>
      )}
    </div>
  );
}
