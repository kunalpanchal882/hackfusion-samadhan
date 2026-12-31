"use client";

import { useState } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { MessageBar } from "./message-bar";

export function Composer({
  starter,
  busy,
  onSend,
  onFiles,
  onVoice,
}: {
  starter: string;
  busy: boolean;
  onSend: (text: string) => void;
  onFiles: (files: File[]) => void;
  onVoice: () => void;
}) {
  const { text } = useText();
  const [value, setValue] = useState(starter);
  const message = value.trim();
  return (
    <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3 pt-2 md:px-6 md:pb-6">
      <MessageBar
        value={value}
        placeholder={text.report.reply}
        busy={busy}
        canSend={message !== ""}
        onChange={setValue}
        onFiles={onFiles}
        onVoice={onVoice}
        onSend={() => {
          onSend(message);
          setValue("");
        }}
      />
    </div>
  );
}
