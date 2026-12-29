"use client";

import { MessagesSquareIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";

export function Brand({ home }: { home: Route }) {
  const { text } = useText();
  return (
    <Link href={home} className="flex min-h-11 items-center gap-2 text-brand">
      <MessagesSquareIcon className="size-8" strokeWidth={2} aria-hidden="true" />
      <span className="text-xl font-bold tracking-tight">{text.app.name}</span>
    </Link>
  );
}
