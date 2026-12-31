import type { AgentRunItem } from "@hackfusion/shared";
import { fill, formatDate, LANGUAGES } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { readCode } from "../read-code";
import { ActivityRow } from "./activity-row";

/** What the assistant did, with its cost. The full trace opens in the tracing tool. */
export async function RunList({ items }: { items: AgentRunItem[] }) {
  const { text, language } = await getText();
  const { admin } = text.staff;
  const { locale } = LANGUAGES[language];
  const statuses: Record<string, string> = admin.runStatuses;
  return items.map(({ id, trigger, status, steps, durationMs, createdAt, error }) => {
    const tokens = steps.reduce(
      (total, step) => total + (step.inputTokens ?? 0) + (step.outputTokens ?? 0),
      0,
    );
    const seconds = durationMs === null ? null : Math.round(durationMs / 1000);
    return (
      <ActivityRow
      date={formatDate(createdAt, language, true)}
        key={id}
        title={`${readCode(trigger)} · ${statuses[status] ?? status}`}
        details={[
          [...new Set(steps.map(({ agent }) => readCode(agent)))].join(", "),
          seconds !== null &&
            new Intl.NumberFormat(locale, { style: "unit", unit: "second" }).format(seconds),
          tokens > 0 && fill(admin.tokens, { count: tokens.toLocaleString(locale) }),
            error,
        ]}
      />
    );
  });
}
