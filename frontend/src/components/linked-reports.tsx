import Link from "next/link";
import type { ReactNode } from "react";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { MoreDetails } from "./more-details";

export interface LinkedReport {
  key: string;
  caseId: string;
  reference: string | null;
  /** The state or deadline, at the end of the row. */
  info: ReactNode;
}

/** The other reports of a problem, folded under its first row. */
export async function LinkedReports({ reports }: { reports: LinkedReport[] }) {
  if (reports.length === 0) return null;
  const { text } = await getText();
  return (
    <MoreDetails label={fill(text.staff.group.more, { count: String(reports.length) })}>
      <ul className="divide-y rounded-xl bg-muted px-3">
        {reports.map(({ key, caseId, reference, info }) => (
          <li key={key}>
            <Link
              href={`/work/cases/${caseId}`}
              className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2 text-sm hover:underline"
            >
              <span className="font-medium text-link">{reference}</span>
              <span className="text-xs">{info}</span>
            </Link>
          </li>
        ))}
      </ul>
    </MoreDetails>
  );
}
