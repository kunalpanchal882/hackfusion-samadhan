"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { CircleCheckIcon } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** The complaint is in. Signing in only adds updates, so nobody has to do it now. */
export function UrgentSent({ item }: { item: CaseDetail }) {
  const { text } = useText();
  return (
    <div role="status" className="grid justify-items-start gap-4 rounded-2xl bg-muted p-6">
      <CircleCheckIcon className="size-6 text-primary" aria-hidden="true" />
      <p className="text-lg font-medium">{text.urgent.sent}</p>
      <p>{fill(text.urgent.number, { ref: item.reference ?? "" })}</p>
      <p className="font-medium">{text.urgent.call}</p>
      <LinkButton href={{ pathname: "/sign-in", query: { next: `/complaints/${item.id}` } }}>
        {text.urgent.follow}
      </LinkButton>
      <p className="text-sm text-muted-foreground">{text.urgent.followHint}</p>
    </div>
  );
}
