"use client";

import { CalendarIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DateCalendar } from "@/components/forms/date-calendar";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

/** A date with its label and a calendar. A form gets it as `2026-12-30`, or empty. */
export function DateField({
  label,
  name,
  defaultValue = "",
  clearable = false,
  onChoose,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  clearable?: boolean;
  onChoose?: (value: string) => void;
}) {
  const { text, language } = useText();
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue);

  function choose(next: string) {
    setValue(next);
    setOpen(false);
    onChoose?.(next);
  }

  return (
    <Field>
      <FieldLabel id={`${id}-label`} htmlFor={id}>
        {label}
      </FieldLabel>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          // Reads the label and the chosen date. The label alone would hide the date.
          aria-labelledby={`${id}-label ${id}-value`}
          className="flex h-14 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring dark:bg-input/30 dark:hover:bg-input/50"
        >
          <span id={`${id}-value`} className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? formatDate(value, language) : text.date.choose}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent
          ref={popup}
          align="start"
          // The chosen day or today, so the arrow keys work at once.
          initialFocus={() => popup.current?.querySelector<HTMLElement>("td button[tabindex='0']")}
          className="w-auto rounded-2xl p-3 shadow-raised"
        >
          <DateCalendar value={value} onChoose={choose} />
          {clearable && value && (
            <Button type="button" variant="ghost" onClick={() => choose("")}>
              {text.date.clear}
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </Field>
  );
}
