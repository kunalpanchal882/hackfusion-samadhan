"use client";

import {
  type PolicyImportResult,
  SUPPLIED_VERSIONS,
} from "@hackfusion/shared";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/forms/action-dialog";
import { Button } from "@/components/ui/button";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { activatePolicy } from "../actions";
import { ImportResult } from "./import-result";

const VERSIONS = ["V1", ...SUPPLIED_VERSIONS] as const;
const numberOf = (version: string) => Number(version.slice(1));

/** One press moves the district to the next version. Versions only go forward, one at a time. */
export function PolicyVersions({ active }: { active: string }) {
  const { admin } = useText().text.staff;
  const [result, setResult] = useState<PolicyImportResult | null>(null);
  const current = numberOf(active);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {VERSIONS.map((version) => {
          const steps = numberOf(version) - current;
          if (version !== "V1" && steps === 1) {
            return (
              <ActionDialog
                key={version}
                label={fill(admin.activate, { version })}
                description={admin.activateText}
                onSubmit={async () => setResult(await activatePolicy(version))}
              />
            );
          }
          return (
            <Button
              key={version}
              variant={steps === 0 ? "secondary" : "outline"}
              disabled
              aria-current={steps === 0 || undefined}
            >
              {steps <= 0 && <CheckIcon aria-hidden="true" />}
              {steps === 0 ? fill(admin.activeNow, { version }) : version}
            </Button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">{admin.versionOrder}</p>
      {result && <ImportResult result={result} />}
    </div>
  );
}
