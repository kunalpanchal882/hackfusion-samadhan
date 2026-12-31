import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { loadCase, removeFile } from "../actions";

/** Takes a file out of an unsent draft. */
export function useRemoveFile(draft: CaseDetail | null, onChange: (draft: CaseDetail) => void) {
  const { run, pending, error } = useAction();
  const [fileId, setFileId] = useState<string | null>(null);

  function remove(id: string) {
    if (!draft) return;
    setFileId(id);
    run(async () => {
      try {
        await removeFile(id);
      } finally {
        // Also after a failure: the file may be gone already.
        onChange(await loadCase(draft.id));
      }
    });
  }
  // A sent complaint keeps its files.
  const allowed = draft?.status === "DRAFT";
  return { remove: allowed ? remove : undefined, removing: pending ? fileId : null, error };
}
