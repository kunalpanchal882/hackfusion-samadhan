"use client";

import { ArrowUpIcon, PaperclipIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, type Ref, useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { COMPLAINT_FILE_TYPES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";
import { VoiceTools } from "./voice-tools";

interface MessageBarProps {
  value: string;
  placeholder: string;
  busy?: boolean;
  canSend: boolean;
  fieldId?: string;
  field?: Ref<HTMLTextAreaElement>;
  onChange: (change: (written: string) => string) => void;
  onSend: () => void;
  onFiles: (files: File[]) => void;
  /** Starts a spoken conversation. */
  onVoice: () => void;
  /** Above the text, such as chosen files. */
  children?: ReactNode;
}

/** One bar to show, write or speak a problem. The same on the home page and in the chat. */
export function MessageBar({
  value,
  placeholder,
  busy = false,
  canSend,
  field,
  fieldId,
  onChange,
  onSend,
  onFiles,
  onVoice,
  children,
}: MessageBarProps) {
  const { text } = useText();
  const [speechProblem, setSpeechProblem] = useState<string | null>(null);

  function sendOnEnter(event: KeyboardEvent) {
    if (!isPlainEnter(event)) return;
    event.preventDefault();
    if (canSend && !busy) onSend();
  }

  return (
    <form
      className="@container grid gap-2 rounded-3xl bg-card p-2 shadow-soft ring-1 ring-panel-line transition-shadow focus-within:shadow-raised focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && canSend) onSend();
      }}
    >
      {children}
      <div className="flex flex-wrap items-center justify-between gap-y-1">
        <textarea
          id={fieldId}
          ref={field}
          rows={1}
          aria-label={placeholder}
          placeholder={placeholder}
          value={value}
          onChange={({ target }) => onChange(() => target.value)}
          onKeyDown={sendOnEnter}
          maxLength={5000}
          className="field-sizing-content max-h-48 min-h-11 min-w-0 flex-1 resize-none bg-transparent order-first basis-full px-2 py-2.5 outline-none placeholder:text-muted-foreground"
        />
        <FileDrop
          compact
          multiple
          Icon={PaperclipIcon}
          label={text.home.addFile}
          accept={COMPLAINT_FILE_TYPES}
          onFiles={onFiles}
        />
        <span className="hidden flex-1 @xs:block" />
        <VoiceTools busy={busy} onChange={onChange} onProblem={setSpeechProblem} onVoice={onVoice} />
        <Button
          type="submit"
          size="icon"
          className="ms-auto @xs:ms-1"
          disabled={busy || !canSend}
          aria-label={text.report.send}
        >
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
