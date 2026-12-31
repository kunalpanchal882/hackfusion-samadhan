"use client";

import type { CaseReveal, DemoReveal } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { castDemoVotes } from "../actions";

export function DemoVotesForm({ votes, onDone }: {
  votes: DemoReveal[];
  onDone: (result: CaseReveal) => void;
}) {
  const { text, language } = useText();
  const { demo } = text.staff.reveal;
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [id, setId] = useState(votes[0].id);
  const [percent, setPercent] = useState(70);
  const waiting = votes.find((vote) => vote.id === id)?.waiting ?? 0;
  // The server splits the votes in the same way.
  const yes = Math.round((waiting * percent) / 100);

  return (
    <form
      className="grid min-w-0 grid-cols-1 gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          onDone(await castDemoVotes(id, percent));
          router.refresh();
        });
      }}
    >
      <SelectField
        label={demo.vote}
        value={id}
        onValueChange={setId}
        required
        options={votes.map((vote) => ({
          value: vote.id,
          label: [
            vote.reference,
            vote.category ? policyText(vote.category, language) : text.cases.untitled,
          ].filter(Boolean).join(" · "),
        }))}
      />
      <div className="grid gap-3">
        <div className="flex justify-between gap-4 text-lg font-semibold tabular-nums">
          <span>{fill(demo.yes, { percent: String(percent) })}</span>
          <span>{fill(demo.no, { percent: String(100 - percent) })}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          onChange={(event) => setPercent(event.target.valueAsNumber)}
          aria-label={demo.share}
          className="h-11 w-full cursor-pointer accent-primary"
        />
        <p className="text-sm text-muted-foreground">
          {fill(demo.preview, {
            voters: String(waiting),
            yes: String(yes),
            no: String(waiting - yes),
          })}
        </p>
      </div>
      <FormError error={error} />
      <Button type="submit" size="lg" disabled={pending || waiting === 0}>
        {pending && <Spinner />}
        {demo.submit}
      </Button>
    </form>
  );
}
