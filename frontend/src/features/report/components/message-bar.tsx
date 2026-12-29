"use client";

import { ArrowUpIcon, CameraIcon } from "lucide-react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { addSpoken, VoiceButton } from "@/components/forms/voice-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useText } from "@/lib/i18n/text-provider";

/** One bar to show, write or speak a problem. The same on the home page and in the chat. */
export function MessageBar({
  value,
  placeholder,
  busy = false,
  canSend,
  field,
  onChange,
  onSend,
  onPhotos,
  children,
}: {
  value: string;
  placeholder: string;
  busy?: boolean;
  canSend: boolean;
  field?: Ref<HTMLTextAreaElement>;
  onChange: (change: (written: string) => string) => void;
  onSend: () => void;
  onPhotos: (files: File[]) => void;
  /** Above the text, such as chosen photos. */
  children?: ReactNode;
}) {
  const { text } = useText();

  function sendOnEnter(event: KeyboardEvent) {
    // Enter also confirms a word while typing Hindi or Marathi.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (canSend && !busy) onSend();
  }

  return (
    <form
      className="grid gap-3 rounded-3xl bg-card p-2 shadow-raised focus-within:ring-2 focus-within:ring-ring"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSend();
      }}
    >
      {children}
      <div className="flex items-end gap-1">
        <FileDrop
          compact
          multiple
          Icon={CameraIcon}
          label={text.home.photo}
          accept="image/jpeg,image/png,image/webp,image/heic"
          onFiles={onPhotos}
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
          className="field-sizing-content max-h-48 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 outline-none placeholder:text-muted-foreground"
        />
        <VoiceButton onText={(spoken) => onChange((written) => addSpoken(written, spoken))} />
        <Button
          type="submit"
          size="icon"
          disabled={busy || !canSend}
          aria-label={text.report.send}
        >
          {busy ? <Spinner /> : <ArrowUpIcon className="size-5" />}
        </Button>
      </div>
    </form>
  );
}
