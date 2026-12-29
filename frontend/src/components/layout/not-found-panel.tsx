"use client";

import { LinkButton } from "@/components/link-button";
import { useText } from "@/lib/i18n/text-provider";
import { PageFrame } from "./page-frame";

export function NotFoundPanel() {
  const { text } = useText();
  return (
    <PageFrame narrow className="text-center">
      <h1 className="text-2xl font-semibold">{text.errors.notFoundTitle}</h1>
      <p className="mt-2 text-muted-foreground">{text.errors.notFound}</p>
      <LinkButton href="/" className="mt-6">
        {text.nav.home}
      </LinkButton>
    </PageFrame>
  );
}
