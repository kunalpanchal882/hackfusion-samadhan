"use client";

import type { CaseReveal, DemoReveal } from "@hackfusion/shared";
import { useEffect, useEffectEvent, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormError } from "@/components/forms/form-error";
import { useAction } from "@/hooks/use-action";
import { RequestError } from "@/lib/api/request-error";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { listDemoVotes } from "../actions";
import { DemoVotesForm } from "./demo-votes-form";

/** Ctrl+Alt+D opens it. It stays closed on a server that does not run a demo. */
export function DemoVotes() {
  const { reveal } = useText().text.staff;
  const [open, setOpen] = useState(false);
  const [votes, setVotes] = useState<DemoReveal[]>([]);
  const [result, setResult] = useState<CaseReveal | null>(null);
  const { run, error } = useAction();

  const show = useEffectEvent((event: KeyboardEvent) => {
    if (!event.ctrlKey || !event.altKey || event.code !== "KeyD" || event.repeat) return;
    event.preventDefault();
    if (open) return setOpen(false);
    run(async () => {
      try {
        setVotes(await listDemoVotes());
      } catch (failure) {
        if (failure instanceof RequestError && failure.status === 403) return;
        setVotes([]);
        setResult(null);
        setOpen(true);
        throw failure;
      }
      setResult(null);
      setOpen(true);
    });
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => show(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader className="pr-10">
          <DialogTitle className="text-2xl font-semibold">{reveal.demo.title}</DialogTitle>
          <DialogDescription className="text-base">{reveal.demo.text}</DialogDescription>
        </DialogHeader>
        <FormError error={error} />
        {result ? (
          <p role="status" className="rounded-xl bg-muted p-4">
            <span className="block font-semibold">
              {result.status === "OPEN" ? reveal.demo.open : reveal.results[result.status]}
            </span>
            {fill(reveal.counts, {
              yes: String(result.approvals),
              no: String(result.rejections),
            })}
          </p>
        ) : votes.length ? (
          <DemoVotesForm votes={votes} onDone={setResult} />
        ) : (
          !error && <p className="rounded-xl bg-muted p-4">{reveal.demo.none}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
