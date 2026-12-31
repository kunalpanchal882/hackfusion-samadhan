"use client";

import { AttachmentList } from "@/components/attachment-list";
import { CheckCircle2Icon, RotateCcwIcon } from "lucide-react";
import type { CaseDetail } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { uploadFile } from "@/lib/api/upload-file";
import { useText } from "@/lib/i18n/text-provider";
import { respondToResolution } from "../actions";
import { PhotoPicker } from "./photo-picker";

/** The citizen decides if the work is done. */
export function ResolutionResponse({
  id,
  resolution,
  evidence,
}: {
  id: string;
  evidence: CaseDetail["attachments"];
  resolution: Pick<NonNullable<CaseDetail["resolution"]>, "id" | "description">;
}) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [disputing, setDisputing] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const respond = (response: "CONFIRM" | "DISPUTE", feedback?: string) =>
    run(async () => {
      // First, because a closed complaint takes no files. A repeat adds nothing twice.
      for (const file of files) await uploadFile(id, "EVIDENCE", file);
      await respondToResolution(id, { resolutionId: resolution.id, response, feedback });
      router.replace(`/complaints/${id}`);
      router.refresh();
    });

  return (
    <section className="grid gap-4 rounded-2xl bg-card p-5 shadow-soft md:p-6">
      <div>
        <h2 className="text-xl font-medium">{text.cases.resolvedTitle}</h2>
        <p className="mt-1 text-muted-foreground">{text.cases.checkWork}</p>
      </div>
      <blockquote className="rounded-xl border-s-4 border-primary bg-muted p-4 break-words whitespace-pre-wrap">
        {resolution.description}
      </blockquote>
      <AttachmentList attachments={evidence} />
      <PhotoPicker files={files} pending={pending} onChange={setFiles} />
      {disputing ? (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            respond("DISPUTE", String(form.get("feedback")));
          }}
        >
          <Field>
            <FieldLabel htmlFor="feedback">{text.cases.feedback}</FieldLabel>
            <Textarea id="feedback" name="feedback" required maxLength={1000} autoFocus />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {text.cases.sendDispute}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setDisputing(false)}>
              {text.common.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => respond("CONFIRM")} disabled={pending}>
            {pending && <Spinner />}
            {!pending && <CheckCircle2Icon aria-hidden="true" />}
            {text.cases.confirm}
          </Button>
          <Button variant="outline" onClick={() => setDisputing(true)} disabled={pending}>
            <RotateCcwIcon aria-hidden="true" />
            {text.cases.dispute}
          </Button>
        </div>
      )}
      <FormError error={error} />
    </section>
  );
}
