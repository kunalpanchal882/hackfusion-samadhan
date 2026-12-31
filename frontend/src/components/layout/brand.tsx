"use client";

import { MessagesSquareIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";

export function Brand({ home }: { home: Route }) {
  const { text } = useText();
  return (
    <Link href={home} aria-label={text.app.name} className="flex min-h-11 items-center gap-2.5 rounded-lg">
      <BrandMark className="size-9" />
      <span className="hidden text-xl tracking-tight min-[22rem]:max-md:inline lg:inline xl:text-3xl">
        {text.app.name}
      </span>
    </Link>
  );
}

export function BrandMark({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center rounded-lg bg-linear-to-br from-brand to-primary-active text-primary-foreground ${className}`}
    >
      <MessagesSquareIcon className="size-3/5" />
    </span>
  );
}
