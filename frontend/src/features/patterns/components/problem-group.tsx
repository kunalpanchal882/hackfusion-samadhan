import type { CaseGroup, GroupedReport, UserRole } from "@hackfusion/shared";
import { UsersIcon } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { getIncident } from "../queries";
import { FinishGroup } from "./finish-group";

const FINISHED = new Set(["RESOLVED", "CLOSED", "CANCELLED"]);

/** The other reports of the same problem on a case, and the button that finishes them together. */
export async function ProblemGroup({
  caseId,
  group,
  role,
}: {
  caseId: string;
  group: CaseGroup | null;
  role: UserRole;
}) {
  // Admins follow single cases and take no part in linking them.
  if (!group || role === "ADMIN") return null;
  const [{ text }, incident] = await Promise.all([getText(), getIncident(group.id)]);
  if (!incident) return null;
  const { group: words } = text.staff;
  const { reports } = incident;
  const mine = reports.filter(({ canFinish }) => canFinish);
  const open = reports.filter(({ status }) => !FINISHED.has(status));
  return (
    <section className="grid gap-2 rounded-xl border border-primary/10 bg-brand-tint/40 p-3">
      <h3 className="flex items-center gap-2 font-semibold">
        <UsersIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {fill(words.title, { count: String(reports.length) })}
      </h3>
      <ul className="divide-y">
        {reports.filter(({ id }) => id !== caseId).map((report) => (
          <li key={report.id} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1">
            <Reference report={report} />
            <StatusBadge status={report.status} forStaff />
          </li>
        ))}
      </ul>
      <FinishGroup incidentId={incident.id} references={mine.map(({ reference }) => reference ?? "")} />
      {role === "OFFICER" && mine.length < 2 && open.length > 1 && (
        <p className="text-sm text-muted-foreground">{words.askSupervisor}</p>
      )}
    </section>
  );
}

/** Another department's case is only a number: its page would say "not found". */
function Reference({ report: { id, reference, canOpen } }: { report: GroupedReport }) {
  if (!canOpen) return <span className="text-sm">{reference}</span>;
  return (
    <Link href={`/work/cases/${id}`} className="flex min-h-11 items-center text-sm font-medium text-link hover:underline">
      {reference}
    </Link>
  );
}
