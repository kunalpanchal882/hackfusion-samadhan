"use client";

import { useState } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { MessageBar } from "./message-bar";

export function Composer({
  starter,
  busy,
  onSend,
  onPhotos,
}: {
  starter: string;
  busy: boolean;
  onSend: (text: string) => void;
  onPhotos: (files: File[]) => void;
}) {
  const { text } = useText();
  const [value, setValue] = useState(starter);
  const message = value.trim();
  return (
    <div className="shrink-0 p-3 md:p-4">
      <MessageBar
        value={value}
        placeholder={text.report.placeholder}
        busy={busy}
        canSend={message !== ""}
        onChange={setValue}
        onPhotos={onPhotos}
        onSend={() => {
          onSend(message);
          setValue("");
        }}
      />
    </div>
  );
}
