import type { Performance } from "@hackfusion/shared";
import { LANGUAGES } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

export async function CompletionRing({ total }: { total: Performance }) {
  const { text, language } = await getText();
  if (!total.submitted) return null;
  const { reports } = text.staff;
  const share = total.finished / total.submitted;
  const format = new Intl.NumberFormat(LANGUAGES[language].locale, { style: "percent" });
  return (
    <figure className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-soft sm:gap-6 sm:px-5">
      <div
        aria-hidden="true"
        className="grid size-20 shrink-0 place-items-center rounded-full sm:size-24"
        style={{ background: `conic-gradient(var(--primary) ${share * 100}%, var(--secondary) 0)` }}
      >
        <span className="grid size-15 place-items-center rounded-full bg-card text-lg font-semibold tabular-nums sm:size-[4.75rem]">
          {format.format(share)}
        </span>
      </div>
      <figcaption className="min-w-0">
        <p className="font-semibold">{reports.completion}<span className="sr-only"> {format.format(share)}</span></p>
        <dl className="mt-1 grid gap-1 text-sm text-muted-foreground">
          {[[reports.finished, total.finished], [reports.submitted, total.submitted]].map(([label, count]) => (
            <div className="flex items-center gap-2" key={label}>
              <dt>{label}</dt>
              <dd className="font-semibold text-foreground tabular-nums">{count.toLocaleString(LANGUAGES[language].locale)}</dd>
            </div>
          ))}
        </dl>
      </figcaption>
    </figure>
  );
}
