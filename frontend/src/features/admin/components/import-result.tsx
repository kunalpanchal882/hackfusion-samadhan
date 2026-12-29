"use client";

import type { PolicyImportResult } from "@hackfusion/shared";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

export function ImportResult({ result: { version, summary } }: { result: PolicyImportResult }) {
  const { admin } = useText().text.staff;
  return (
    <p role="status" className="rounded-lg bg-success-tint px-4 py-3 text-sm">
      {summary
        ? fill(admin.imported, {
            version,
            changed: String(summary.casesChanged),
            reviewed: String(summary.casesReviewed),
          })
        : `${version}: ${admin.importStatuses.UNCHANGED}`}
    </p>
  );
}
