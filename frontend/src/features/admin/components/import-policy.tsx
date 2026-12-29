"use client";

import {
  importPolicySchema,
  type PolicyFileName,
  type PolicyFiles,
  type PolicyImportResult,
  policyFilesSchema,
} from "@hackfusion/shared";
import { FileCheckIcon, FileTextIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { importPolicy } from "../actions";
import { ImportResult } from "./import-result";

const NAMES = Object.keys(policyFilesSchema.shape) as PolicyFileName[];

/** A folder may hold other files too, such as a readme. Those are left out. */
async function readPolicyFiles(files: File[]): Promise<Partial<PolicyFiles>> {
  const known = files.flatMap((file) => {
    const name = NAMES.find((candidate) => candidate === file.name);
    return name ? [{ name, file }] : [];
  });
  const texts = await Promise.all(
    known.map(async ({ name, file }) => [name, await file.text()] as const),
  );
  return Object.fromEntries(texts);
}

export function ImportPolicy() {
  const { admin } = useText().text.staff;
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [files, setFiles] = useState<Partial<PolicyFiles>>({});
  const [result, setResult] = useState<PolicyImportResult | null>(null);
  const missing = NAMES.filter((name) => !files[name]);

  function submit(version: string) {
    setResult(null);
    run(async () => {
      try {
        const input = importPolicySchema.parse({ version, files });
        setResult(await importPolicy(input));
        setFiles({});
      } finally {
        // A rejected import is in the history below, with the lines to fix.
        router.refresh();
      }
    });
  }

  return (
    <form
      className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(String(new FormData(event.currentTarget).get("version")).trim().toUpperCase());
      }}
    >
      <div>
        <h2 className="text-xl font-medium">{admin.importTitle}</h2>
        <p className="mt-1 text-muted-foreground">{admin.importText}</p>
      </div>
      <Field>
        <FieldLabel htmlFor="version">{admin.version}</FieldLabel>
        <Input id="version" name="version" required pattern="[Vv][1-9][0-9]{0,3}" />
      </Field>
      <FileDrop
        label={admin.files}
        accept=".csv,text/csv"
        multiple
        Icon={FileTextIcon}
        onFiles={async (chosen) => {
          const added = await readPolicyFiles(chosen);
          setFiles((current) => ({ ...current, ...added }));
        }}
      />
      <ul className="grid gap-1 text-sm">
        {NAMES.filter((name) => files[name]).map((name) => (
          <li key={name} className="flex items-center gap-2">
            <FileCheckIcon className="size-4 text-success" aria-hidden="true" />
            {name}
          </li>
        ))}
      </ul>
      {missing.length > 0 && missing.length < NAMES.length && (
        <p className="text-sm">{fill(admin.filesMissing, { files: missing.join(", ") })}</p>
      )}
      <FormError error={error} />
      {result && <ImportResult result={result} />}
      <Button type="submit" disabled={pending || missing.length > 0}>
        {pending && <Spinner />}
        {admin.import}
      </Button>
    </form>
  );
}
