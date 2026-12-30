"use client";

import { BROKEN_V3, type BrokenPolicy, type PolicyProblem } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { RequestError } from "@/lib/api/request-error";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { tryBrokenPolicy } from "../actions";
import { ProblemList } from "./problem-list";

/** Shows what happens to a V3 with a mistake: it is refused, and the active version stays. */
export function BrokenPolicyTest({ active }: { active: string }) {
  const { admin } = useText().text.staff;
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [problems, setProblems] = useState<PolicyProblem[]>([]);

  const attempt = (mistake: BrokenPolicy) => {
    setProblems([]);
    run(async () => {
      try {
        await tryBrokenPolicy(mistake);
      } catch (failure) {
        const found = failure instanceof RequestError ? failure.problems : [];
        if (found.length === 0) throw failure;
        setProblems(found);
      }
      router.refresh();
    });
  };

  return (
    <section className="grid gap-3 rounded-2xl bg-card p-5 shadow-soft md:p-6">
      <div>
        <h2 className="text-xl font-medium">{admin.brokenTitle}</h2>
        <p className="mt-1 text-muted-foreground">{admin.brokenText}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {BROKEN_V3.map((mistake) => (
          <Button
            key={mistake}
            variant="outline"
            size="compact"
            disabled={pending}
            onClick={() => attempt(mistake)}
          >
            {admin.broken[mistake]}
          </Button>
        ))}
      </div>
      <FormError error={error} />
      {problems.length > 0 && (
        <div role="alert" className="grid gap-2 rounded-lg bg-danger-tint p-4 text-sm">
          <p className="font-medium text-destructive">
            {fill(admin.brokenRefused, { version: active })}
          </p>
          <ProblemList problems={problems} line={admin.line} />
        </div>
      )}
    </section>
  );
}
