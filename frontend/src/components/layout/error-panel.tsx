"use client";

import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { PageFrame } from "./page-frame";

export function ErrorPanel({ onRetry }: { onRetry: () => void }) {
  const { text } = useText();
  return (
    <PageFrame narrow className="text-center">
      <div role="alert">
        <h1 className="text-2xl font-semibold">{text.errors.title}</h1>
        <p className="mt-2 text-muted-foreground">{text.errors.generic}</p>
      </div>
      <Button className="mt-6" onClick={onRetry}>
        {text.common.retry}
      </Button>
    </PageFrame>
  );
}
