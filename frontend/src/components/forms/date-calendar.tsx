"use client";

import { format, parse } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { DATE_FORMAT, LANGUAGES, todayInIndia } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";
import { useText } from "@/lib/i18n/text-provider";

const toDate = (value: string) => parse(value, DATE_FORMAT, new Date(0));

/** One month to pick a day from. Rendered only while open, because it needs the current date. */
export function DateCalendar({
  className,
  value,
  onChoose,
}: {
  className?: string;
  value: string;
  onChoose: (value: string) => void;
}) {
  const { text, language } = useText();
  const selected = value ? toDate(value) : undefined;
  // The calendar package has no Marathi. The browser knows all three languages.
  const show = (options: Intl.DateTimeFormatOptions) => (date: Date) =>
    new Intl.DateTimeFormat(LANGUAGES[language].locale, options).format(date);
  return (
    <Calendar
      lang={LANGUAGES[language].tag}
      mode="single"
      required
      selected={selected}
      defaultMonth={selected}
      today={toDate(todayInIndia())}
      onSelect={(date: Date) => onChoose(format(date, DATE_FORMAT))}
      formatters={{
        formatCaption: show({ month: "long", year: "numeric" }),
        formatWeekdayName: show({ weekday: "short" }),
        formatDay: show({ day: "numeric" }),
      }}
      labels={{
        labelPrevious: () => text.date.previousMonth,
        labelNext: () => text.date.nextMonth,
        labelDayButton: show({ dateStyle: "full" }),
        labelGrid: show({ month: "long", year: "numeric" }),
        labelWeekday: show({ weekday: "long" }),
      }}
      // The same roundness as our buttons. Any other value gives the first and last day flat sides.
      className={cn("p-0 [--cell-radius:calc(infinity*1px)] [--cell-size:--spacing(11)]", className)}
    />
  );
}
