"use client";

import { ImagePlusIcon, type LucideIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

/** Opens the file picker: a dashed area, or a round button in a row of tools. */
export function FileDrop({
  label,
  accept,
  multiple = false,
  pending = false,
  compact = false,
  Icon = ImagePlusIcon,
  onFiles,
}: {
  label: string;
  accept: string;
  multiple?: boolean;
  pending?: boolean;
  compact?: boolean;
  Icon?: LucideIcon;
  onFiles: (files: File[]) => void;
}) {
  const { text } = useText();
  return (
    <label
      title={compact ? label : undefined}
      className={cn(
        "flex cursor-pointer items-center justify-center gap-2 px-4 text-center text-sm font-medium transition-colors duration-200 has-disabled:cursor-wait has-focus-visible:ring-2 has-focus-visible:ring-ring",
        compact
          ? "size-11 shrink-0 rounded-full px-0 hover:bg-muted"
          : "min-h-14 rounded-xl border border-dashed border-input hover:bg-muted",
      )}
    >
      {pending ? <Spinner /> : <Icon className="size-5 shrink-0" aria-hidden="true" />}
      <span className={cn(compact && "sr-only")}>
        {pending ? text.draft.uploading : label}
      </span>
      <input
        type="file"
        multiple={multiple}
        className="sr-only"
        accept={accept}
        disabled={pending}
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </label>
  );
}
