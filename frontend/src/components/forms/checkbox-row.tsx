import { CheckIcon } from "lucide-react";
import type { ComponentProps } from "react";

/** A checkbox with its label. The whole row can be pressed. */
export function CheckboxRow({
  label,
  note,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className"> & { label: string; note?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <span className="relative flex size-6 shrink-0">
        <input
          type="checkbox"
          className="peer size-6 cursor-pointer appearance-none rounded border border-input transition-colors duration-200 outline-none checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          {...props}
        />
        <CheckIcon
          className="pointer-events-none absolute inset-1 size-4 text-background opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden="true"
        />
      </span>
      {note ? (
        <span className="py-1.5">
          {label}
          <span className="block text-sm text-muted-foreground">{note}</span>
        </span>
      ) : (
        label
      )}
    </label>
  );
}
