import type { AuditEntry } from "@hackfusion/shared";
import Link from "next/link";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { readCode } from "../read-code";
import { ActivityRow } from "./activity-row";

export async function AuditList({ items }: { items: AuditEntry[] }) {
  const { text, language } = await getText();
  const { admin, roles } = text.staff;
  const actors: Record<AuditEntry["actor"], string> = {
    AI_SYSTEM: admin.assistant,
    HUMAN_OFFICER: roles.OFFICER,
    CITIZEN: roles.CITIZEN,
    SYSTEM: admin.system,
  };
  return items.map(({ id, action, user, actor, at, reference, person, summary }) => (
    <ActivityRow
      date={formatDate(at, language, true)}
      key={id}
      title={
        reference ? (
          <>
            {readCode(action)} ·{" "}
            <Link
              href={`/work/cases?search=${encodeURIComponent(reference)}`}
              className="inline-block text-link underline underline-offset-4"
            >
              {fill(admin.complaint, { reference })}
            </Link>
          </>
        ) : (
          [readCode(action), person].filter(Boolean).join(" · ")
        )
      }
      details={[
        // Some entries only repeat the action's code.
        !summary.startsWith(action) && summary,
        user?.name ?? actors[actor],
        user && roles[user.role],
      ]}
    />
  ));
}
