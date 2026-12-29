"use client";

import { ImagePlusIcon, type LucideIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { useText } from "@/lib/i18n/text-provider";

/** A dashed area that opens the file picker. */
export function FileDrop({
  label,
  accept,
  multiple = false,
  pending = false,
  Icon = ImagePlusIcon,
  onFiles,
}: {
  label: string;
  accept: string;
  multiple?: boolean;
  pending?: boolean;
  Icon?: LucideIcon;
  onFiles: (files: File[]) => void;
}) {
  const { text } = useText();
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input px-4 text-center text-sm font-medium transition-colors duration-200 hover:bg-muted has-disabled:cursor-wait has-focus-visible:ring-2 has-focus-visible:ring-ring">
      {pending ? <Spinner /> : <Icon className="size-5 shrink-0" aria-hidden="true" />}
      {pending ? text.draft.uploading : label}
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
