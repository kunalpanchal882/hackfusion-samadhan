"use client";

import { FileIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { RemoveButton } from "@/components/forms/remove-button";
import { isShownAsPicture } from "@/lib/api/limits";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** A photo or file that is not uploaded yet. */
export function ChosenFile({ file, onRemove }: { file: File; onRemove: () => void }) {
  const { text } = useText();
  const [url] = useState(() => URL.createObjectURL(file));
  return (
    <span className="relative block size-20">
      {isShownAsPicture(file.type) ? (
        <Image
          unoptimized
          fill
          alt={file.name}
          src={url}
          className="rounded-xl object-cover"
        />
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-1 rounded-xl bg-muted p-2 text-xs">
          <FileIcon className="size-5" aria-hidden="true" />
          <span className="w-full truncate text-center">{file.name}</span>
        </span>
      )}
      <RemoveButton
        label={fill(text.home.removeFile, { name: file.name })}
        onRemove={() => {
          URL.revokeObjectURL(url);
          onRemove();
        }}
      />
    </span>
  );
}
