"use client";

import { useText } from "@/lib/i18n/text-provider";

export function SkipLink() {
  const { text } = useText();
  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-3 focus:text-background"
    >
      {text.app.skip}
    </a>
  );
}
