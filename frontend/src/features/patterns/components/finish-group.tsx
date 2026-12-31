"use client";

import type { GroupFinished } from "@hackfusion/shared";
import { ListChecksIcon } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { finishGroup } from "../actions";

/** One report of the fix for every linked case. Says which ones stay open, and why. */
export function FinishGroup({ incidentId, references }: { incidentId: string; references: string[] }) {
  const { text } = useText();
  const { group, case: words } = text.staff;
  const [result, setResult] = useState<GroupFinished | null>(null);
  return (
    <>
      {references.length > 1 && (
        <ActionDialog
          label={fill(group.finish, { count: String(references.length) })}
          icon={<ListChecksIcon aria-hidden="true" />}
          description={group.whatHappens}
          button={{ variant: "secondary", className: "h-auto min-h-11 w-full whitespace-normal" }}
          onSubmit={async (form) => setResult(await finishGroup(incidentId, String(form.get("note"))))}
        >
          <p className="rounded-xl bg-muted px-4 py-3 text-sm wrap-anywhere">{references.join(", ")}</p>
          <NoteField label={words.whatFixed} minLength={10} maxLength={2000} />
        </ActionDialog>
      )}
      {result && (
        <div role="status" className="grid gap-1 rounded-xl bg-muted p-3 text-sm">
          <p className="font-medium">{fill(group.done, { count: String(result.finished.length) })}</p>
          {result.open.length > 0 && (
            <>
              <p>{group.staysOpen}:</p>
              <ul className="grid gap-1">
                {result.open.map(({ id, reference, reason }) => (
                  <li key={id}>
                    <span className="font-medium">{reference}</span> · {group.reasons[reason]}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </>
  );
}
