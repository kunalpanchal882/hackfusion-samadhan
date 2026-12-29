"use client";

import { ArrowUpIcon } from "lucide-react";
import { useState } from "react";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Spinner } from "@/components/ui/spinner";
import { useText } from "@/lib/i18n/text-provider";

export function Composer({
  starter,
  busy,
  onSend,
}: {
  starter: string;
  busy: boolean;
  onSend: (text: string) => void;
}) {
  const { text } = useText();
  const [value, setValue] = useState(starter);
  const message = value.trim();
  return (
    <PromptInput
      className="shrink-0 px-4 pb-4 md:px-6 md:pb-6"
      onSubmit={() => {
        if (busy || !message) return;
        onSend(message);
        setValue("");
      }}
    >
      <PromptInputBody>
        <PromptInputTextarea
          aria-label={text.report.placeholder}
          placeholder={text.report.placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={5000}
          autoFocus={starter !== ""}
          className="min-h-12 text-base"
        />
      </PromptInputBody>
      <PromptInputFooter className="justify-end">
        <PromptInputSubmit
          disabled={busy || !message}
          aria-label={text.report.send}
          className="size-11 rounded-full"
        >
          {busy ? <Spinner /> : <ArrowUpIcon className="size-5" />}
        </PromptInputSubmit>
      </PromptInputFooter>
    </PromptInput>
  );
}
