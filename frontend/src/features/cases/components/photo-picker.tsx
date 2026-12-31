"use client";

import { useState } from "react";
import { ChosenFile } from "@/components/chosen-file";
import { FileDrop } from "@/components/forms/file-drop";
import { COMPLAINT_FILE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";

/** Photos that go out together with an answer. */
export function PhotoPicker({
  files,
  pending,
  onChange,
}: {
  files: File[];
  pending: boolean;
  onChange: (files: File[]) => void;
}) {
  const { text } = useText();
  const [tooLarge, setTooLarge] = useState(false);
  return (
    <div className="grid gap-3">
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-4 pt-3">
          {files.map((file) => (
            <li key={`${file.name}-${file.lastModified}-${file.size}`}>
              <ChosenFile file={file} onRemove={() => onChange(files.filter((other) => other !== file))} />
            </li>
          ))}
        </ul>
      )}
      <FileDrop
        label={text.cases.addProof}
        accept={COMPLAINT_FILE_TYPES}
        multiple
        pending={pending && files.length > 0}
        onFiles={(added) => {
          const fitting = added.filter(({ size }) => size <= MAX_UPLOAD_BYTES);
          setTooLarge(fitting.length < added.length);
          onChange([...files, ...fitting]);
        }}
      />
      {tooLarge && (
        <p role="alert" className="text-sm text-destructive">
          {text.draft.tooLarge}
        </p>
      )}
    </div>
  );
}
