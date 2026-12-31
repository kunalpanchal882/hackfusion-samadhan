import { XIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";

/** Sits on the corner of a file. Its parent must be `relative`. */
export function RemoveButton({
  label,
  onRemove,
  pending = false,
  disabled = pending,
}: {
  label: string;
  onRemove: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      disabled={disabled}
      aria-label={label}
      className="absolute -top-3 -right-3 flex size-11 items-center justify-center"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-background">
        {pending ? <Spinner className="size-3.5" /> : <XIcon className="size-3.5" aria-hidden="true" />}
      </span>
    </button>
  );
}
