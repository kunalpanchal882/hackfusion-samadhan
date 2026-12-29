import type { Performance } from "@hackfusion/shared";
import { LANGUAGES } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

/** One loud number, like a home's rating, then the counts behind it. */
export async function PerformanceSummary({ total }: { total: Performance }) {
  const { text, language } = await getText();
  const { reports } = text.staff;
  const { locale } = LANGUAGES[language];
  const count = (value: number) => value.toLocaleString(locale);
  const stats: [string, string][] = [
    [reports.submitted, count(total.submitted)],
    [reports.open, count(total.open)],
    [reports.overdue, count(total.overdue)],
    [reports.finished, count(total.finished)],
    [reports.escalated, count(total.escalated)],
    [reports.disputed, count(total.disputed)],
    [
      reports.hours,
      total.medianHoursToFix === null ? "—" : count(Math.round(total.medianHoursToFix)),
    ],
  ];
  return (
    <section className="grid grid-cols-1 gap-8">
      <div className="text-center">
        {total.onTimeShare === null ? (
          <p className="text-lg text-muted-foreground">{reports.notYet}</p>
        ) : (
          <>
            <p className="text-rating font-bold">
              {new Intl.NumberFormat(locale, { style: "percent" }).format(total.onTimeShare)}
            </p>
            <p className="font-semibold">{reports.onTime}</p>
          </>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4 lg:grid-cols-7">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col justify-between gap-2 bg-background p-4 last:max-sm:col-span-2 last:sm:max-lg:col-span-2"
          >
            <dt className="text-sm">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
