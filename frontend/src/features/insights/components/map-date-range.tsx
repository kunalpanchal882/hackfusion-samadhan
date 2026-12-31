"use client";

import { CalendarDaysIcon, ChevronDownIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { DateCalendar } from "@/components/forms/date-calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

const BOUNDS = ["from", "to"] as const;
type Bound = typeof BOUNDS[number];

export function MapDateRange({ from = "", to = "" }: { from?: string; to?: string }) {
  const { text, language } = useText();
  const { reports } = text.staff;
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ from, to });
  const [bound, setBound] = useState<Bound>("from");
  const dates = [
    from && reports.from + " " + formatDate(from, language),
    to && reports.to + " " + formatDate(to, language),
  ].filter(Boolean).join(" · ");
  const invalid = Boolean(draft.from && draft.to && draft.from > draft.to);

  function apply(range: Record<Bound, string>) {
    const next = new URLSearchParams(params);
    for (const key of BOUNDS) {
      if (range[key]) next.set(key, range[key]);
      else next.delete(key);
    }
    setOpen(false);
    router.push(next.size ? `/work/map?${next}` : "/work/map", { scroll: false });
  }

  return (
    <Popover open={open} onOpenChange={(next) => {
      if (next) {
        setDraft({ from, to });
        setBound("from");
      }
      setOpen(next);
    }}>
      <PopoverTrigger className="group flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-input px-3 text-left text-sm hover:bg-muted">
        <CalendarDaysIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1 wrap-anywhere">{dates || text.common.allDates}</span>
        <ChevronDownIcon className="size-4 shrink-0 group-data-[popup-open]:rotate-180" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-(--available-height) w-[min(23rem,calc(100vw-1rem))] gap-3 overflow-y-auto rounded-2xl p-3 shadow-raised">
        <PopoverTitle className="text-base font-semibold">{text.date.range}</PopoverTitle>
        <div className="grid grid-cols-2 gap-2">
          {BOUNDS.map((key) => (
            <button
              key={key} type="button" aria-pressed={bound === key} onClick={() => setBound(key)}
              className={cn("grid min-h-11 min-w-0 gap-0.5 rounded-lg border p-2 text-left text-sm",
                bound === key && "border-primary bg-brand-tint")}
            >
              <span className="text-xs text-muted-foreground">{reports[key]}</span>
              <span className="font-medium wrap-anywhere">{draft[key] ? formatDate(draft[key], language) : text.date.choose}</span>
            </button>
          ))}
        </div>
        <div className="grid justify-items-center">
          <DateCalendar
            key={bound} className="max-[380px]:[--cell-size:--spacing(9)]" value={draft[bound]}
            onChoose={(value) => {
              setDraft((current) => ({ ...current, [bound]: value }));
              if (bound === "from") setBound("to");
            }}
          />
        </div>
        {draft[bound] && (
          <Button variant="ghost" size="compact" className="justify-self-center"
            onClick={() => setDraft((current) => ({ ...current, [bound]: "" }))}>
            {text.date.clear} · {reports[bound]}
          </Button>
        )}
        {invalid && <p role="alert" className="text-sm text-destructive">{text.date.rangeError}</p>}
        <div className="flex flex-wrap justify-between gap-2 border-t pt-3">
          <Button variant="ghost" size="compact" onClick={() => apply({ from: "", to: "" })}>
            {text.date.clearRange}
          </Button>
          <Button size="compact" disabled={invalid} onClick={() => apply(draft)}>
            {text.date.applyRange}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
