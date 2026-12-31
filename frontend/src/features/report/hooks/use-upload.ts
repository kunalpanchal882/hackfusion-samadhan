import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { MAX_UPLOAD_BYTES } from "@/lib/api/limits";
import { uploadFile } from "@/lib/api/upload-file";
import { loadCase } from "../actions";

/** Adds files to a draft. Never rejects: the caller can go on, and the problem is shown. */
export function useUpload({
  getDraft,
  onChange,
}: {
  /** May create the draft. */
  getDraft: () => Promise<CaseDetail>;
  onChange: (draft: CaseDetail) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [tooLarge, setTooLarge] = useState(false);

  async function upload(files: File[]): Promise<void> {
    const fitting = files.filter(({ size }) => size <= MAX_UPLOAD_BYTES);
    setTooLarge(fitting.length < files.length);
    if (fitting.length === 0) return;
    setPending(true);
    setError(null);
    try {
      const { id } = await getDraft();
      try {
        for (const file of fitting) await uploadFile(id, "COMPLAINT", file);
      } finally {
        // Shows the files that arrived, also when a later one failed.
        onChange(await loadCase(id));
      }
    } catch (failure) {
      setError(failure);
    }
    setPending(false);
  }

  return { upload, pending, error, tooLarge };
}

export type Upload = ReturnType<typeof useUpload>;
