import type { AuditEntry } from "@hackfusion/shared";
import { formatDate } from "@/lib/i18n/language";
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
  return items.map(({ id, action, user, actor, at }) => (
    <ActivityRow
      key={id}
      title={readCode(action)}
      details={[
        user?.name ?? actors[actor],
        user && roles[user.role],
        formatDate(at, language, true),
      ]}
    />
  ));
}
