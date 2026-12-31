"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { PencilLineIcon, ShieldCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";

/** What will be sent, with the missing parts marked. */
export function DraftSummary({
  draft,
  onEdit,
  pending,
}: {
  draft: CaseDetail;
  onEdit: () => void;
  pending: boolean;
}) {
  const { text, language } = useText();
  const place = [draft.locality, draft.taluka && policyText(draft.taluka, language)]
    .filter(Boolean)
    .join(", ");
  return (
    <div className="grid gap-4">
      <dl className="divide-y rounded-2xl bg-card shadow-soft px-5">
        <Row label={text.draft.description} value={draft.description} />
        <Row
          label={text.draft.category}
          value={draft.category && policyText(draft.category.subcategory, language)}
        />
        <Row label={text.cases.location} value={draft.taluka && place} />
        {draft.affectedPopulation !== null && (
          <Row
            label={text.draft.people}
            value={draft.affectedPopulation.toLocaleString(LANGUAGES[language].locale)}
          />
        )}
        {draft.openQuestions.map((question) => (
          <Row
            key={question.fieldId}
            label={policyText(question.prompt, language)}
            value={null}
          />
        ))}
      </dl>
      {draft.identityProtected && (
        <p className="flex gap-3 rounded-xl bg-info-tint p-4 text-sm">
          <ShieldCheckIcon className="size-5 shrink-0" aria-hidden="true" />
          {text.draft.protected}
        </p>
      )}
      <Button
        variant="outline"
        onClick={onEdit}
        disabled={pending}
        className="justify-self-start"
      >
        <PencilLineIcon aria-hidden="true" />
        {text.common.edit}
      </Button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  const { text } = useText();
  return (
    <div className="py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words whitespace-pre-wrap">
        {value || (
          <span className="rounded-full bg-warning-tint px-3 py-1 text-sm font-medium text-warning">
            {text.draft.missing}
          </span>
        )}
      </dd>
    </div>
  );
}
