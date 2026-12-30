"use client";

import { ArrowUpIcon, PaperclipIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, type Ref, useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { COMPLAINT_FILE_TYPES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";
import { VoiceTools } from "./voice-tools";

/** One bar to show, write or speak a problem. The same on the home page and in the chat. */
export function MessageBar({
  value,
  placeholder,
  busy = false,
  canSend,
  field,
  onChange,
  onSend,
  onFiles,
  onVoice,
  children,
}: {
  value: string;
  placeholder: string;
  busy?: boolean;
  canSend: boolean;
  field?: Ref<HTMLTextAreaElement>;
  onChange: (change: (written: string) => string) => void;
  onSend: () => void;
  onFiles: (files: File[]) => void;
  /** Starts a spoken conversation. */
  onVoice: () => void;
  /** Above the text, such as chosen files. */
  children?: ReactNode;
}) {
  const { text } = useText();
  const [speechProblem, setSpeechProblem] = useState<string | null>(null);

  function sendOnEnter(event: KeyboardEvent) {
    if (!isPlainEnter(event)) return;
    event.preventDefault();
    if (canSend && !busy) onSend();
  }

  return (
    <form
      className="@container grid gap-3 rounded-3xl bg-card p-2 shadow-raised focus-within:ring-2 focus-within:ring-ring"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSend();
      }}
    >
      {children}
      <div className="flex items-end gap-1 max-md:flex-wrap">
        <FileDrop
          compact
          multiple
          Icon={PaperclipIcon}
          label={text.home.addFile}
          accept={COMPLAINT_FILE_TYPES}
          onFiles={onFiles}
        />
        <textarea
          ref={field}
          rows={1}
          aria-label={text.report.placeholder}
          placeholder={placeholder}
          value={value}
          onChange={({ target }) => onChange(() => target.value)}
          onKeyDown={sendOnEnter}
          maxLength={5000}
          className="field-sizing-content max-h-48 min-h-11 min-w-0 flex-1 resize-none bg-transparent max-md:order-first max-md:basis-full px-2 py-2.5 outline-none placeholder:text-muted-foreground"
        />
        <span className="flex-1 md:hidden" />
        <VoiceTools
          busy={busy}
          onChange={onChange}
          onProblem={setSpeechProblem}
          onVoice={onVoice}
        />
        <Button type="submit" size="icon" disabled={busy || !canSend} aria-label={text.report.send}>
          {busy ? <Spinner /> : <ArrowUpIcon className="size-5" />}
        </Button>
      </div>
      {speechProblem && (
        <p role="alert" className="px-3 pb-1 text-sm text-destructive">
          {speechProblem}
        </p>
      )}
    </form>
  );
}

/** Enter also confirms a word while typing Hindi or Marathi. */
const isPlainEnter = (event: KeyboardEvent) =>
  event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;
