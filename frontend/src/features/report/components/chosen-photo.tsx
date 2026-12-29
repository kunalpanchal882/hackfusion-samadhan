"use client";

import { XIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** A photo that is not uploaded yet. */
export function ChosenPhoto({ file, onRemove }: { file: File; onRemove: () => void }) {
  const { text } = useText();
  const [url] = useState(() => URL.createObjectURL(file));
  return (
    <span className="relative block size-20">
      <Image
        unoptimized
        fill
        alt={file.name}
        src={url}
        className="rounded-xl object-cover"
      />
      <button
        type="button"
        onClick={() => {
          URL.revokeObjectURL(url);
          onRemove();
        }}
        aria-label={fill(text.home.removePhoto, { name: file.name })}
        className="absolute -top-3 -right-3 flex size-11 items-center justify-center"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-background">
          <XIcon className="size-3.5" aria-hidden="true" />
        </span>
      </button>
    </span>
  );
}
