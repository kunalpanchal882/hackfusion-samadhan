"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useText } from "@/lib/i18n/text-provider";

export interface Option {
  value: string;
  label: string;
}

export interface OptionGroup {
  label: string;
  options: Option[];
}

export interface ChoiceProps {
  /** Joins it to a label. */
  id?: string;
  "aria-label"?: string;
  name?: string;
  /** Plain options, or options under headings. */
  options: Option[] | OptionGroup[];
  /** Text of a first option without a value. A required choice has only a hint instead. */
  empty?: string;
  value?: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onValueChange?: (value: string) => void;
}

/** The one dropdown of the app. It sends its value with a form, as a native select does. */
export function Choice({
  id,
  "aria-label": ariaLabel,
  compact,
  options,
  empty,
  required,
  onValueChange,
  ...props
}: ChoiceProps) {
  const { text } = useText();
  const groups = options.map((entry) =>
    "options" in entry ? entry : { label: "", options: [entry] },
  );
  const all = groups.flatMap((group) => group.options);
  const first = empty !== undefined && !required ? [{ value: "", label: empty }] : [];
  return (
    <Select
      items={[...first, ...all]}
      required={required}
      onValueChange={(value) => onValueChange?.(value ?? "")}
      {...props}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn("w-full rounded-lg px-3", compact ? "text-sm data-[size=default]:h-11" : "text-base data-[size=default]:h-14")}
      >
        <SelectValue placeholder={empty ?? text.common.choose} className="truncate" />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        className="max-h-[min(var(--available-height),24rem)] rounded-xl p-1 shadow-raised"
      >
        {first.map((option) => (
          <ChoiceItem key="" option={option} />
        ))}
        {groups.map(({ label, options: inside }) =>
          label ? (
            <SelectGroup key={label} className="p-0">
              <SelectLabel className="px-3 pt-3 pb-1 font-medium">{label}</SelectLabel>
              {inside.map((option) => (
                <ChoiceItem key={option.value} option={option} />
              ))}
            </SelectGroup>
          ) : (
            inside.map((option) => <ChoiceItem key={option.value} option={option} />)
          ),
        )}
      </SelectContent>
    </Select>
  );
}

/** Tall enough for a finger. Long names go on a second line. */
function ChoiceItem({ option: { value, label } }: { option: Option }) {
  return (
    <SelectItem
      value={value}
      className="min-h-11 cursor-pointer rounded-lg py-2 pl-3 text-base *:shrink *:whitespace-normal"
    >
      {label}
    </SelectItem>
  );
}
