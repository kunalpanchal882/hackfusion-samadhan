import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";

/** The rest of a long list, one click away. */
export function MoreDetails({
  label,
  open,
  children,
}: {
  label: string;
  /** Unfolded from the start. */
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group/more" open={open}>
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full text-sm font-medium text-primary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDownIcon
          className="size-4 transition-transform duration-200 group-open/more:rotate-180"
          aria-hidden="true"
        />
      </summary>
      {children}
    </details>
  );
}
