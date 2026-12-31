import type { Performance } from "@hackfusion/shared";
import {
  ArrowUpRightIcon, CircleCheckIcon, ClockAlertIcon, FolderOpenIcon, InboxIcon,
  type LucideIcon, RotateCcwIcon, TimerIcon,
} from "lucide-react";
import { fill, LANGUAGES } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { CompletionRing } from "./completion-ring";
import { ENOUGH_CASES, judgedCases } from "../on-time";

/** One loud number, then the counts behind it. */
export async function PerformanceSummary({ total }: { total: Performance }) {
  const { text, language } = await getText();
  const { reports } = text.staff;
  const { locale } = LANGUAGES[language];
  const count = (value: number) => value.toLocaleString(locale);
  const judged = judgedCases(total);
  const stats: [LucideIcon, string, string][] = [
    [FolderOpenIcon, reports.open, count(total.open)],
    [ClockAlertIcon, reports.overdue, count(total.overdue)],
    [InboxIcon, reports.submitted, count(total.submitted)],
    [CircleCheckIcon, reports.finished, count(total.finished)],
    [ArrowUpRightIcon, reports.escalated, count(total.escalated)],
    [RotateCcwIcon, reports.disputed, count(total.disputed)],
    [
      TimerIcon,
      reports.hours,
      total.medianHoursToFix === null
        ? "—"
        : total.medianHoursToFix < 1
          ? reports.underHour
          : count(Math.round(total.medianHoursToFix)),
    ],
  ];
  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="grid items-stretch gap-3 sm:grid-cols-2">
        <CompletionRing total={total} />
        <div className="grid content-center rounded-2xl bg-card p-4 text-center">
        {total.onTimeShare === null ? (
          <p className="text-lg text-muted-foreground">{reports.notYet}</p>
        ) : (
          <>
            {judged >= ENOUGH_CASES && (
              <p className="text-4xl font-bold">
                {new Intl.NumberFormat(locale, { style: "percent" }).format(total.onTimeShare)}
              </p>
            )}
            <p className={judged >= ENOUGH_CASES ? "font-semibold" : "text-3xl font-semibold"}>
              {fill(reports.fewText, {
                count: count(Math.round(total.onTimeShare * judged)),
                total: count(judged),
              })}
            </p>
            {judged < ENOUGH_CASES && <p className="mt-1 text-muted-foreground">{reports.few}</p>}
          </>
        )}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border shadow-soft sm:grid-cols-4 xl:grid-cols-7">
        {stats.map(([Icon, label, value]) => (
          <div
            key={label}
            className="flex flex-col justify-between gap-1 bg-card p-3 last:max-sm:col-span-2 last:sm:max-xl:col-span-2"
          >
            <dt className="text-sm text-muted-foreground">
              <Icon aria-hidden="true" className="mb-2 size-5 text-primary" />
              {label}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
