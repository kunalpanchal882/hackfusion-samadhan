"use client";

import { MenuIcon } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useText } from "@/lib/i18n/text-provider";

/** The pill in the corner of the header: a menu icon and the person's initial. */
export function AccountMenu({
  name,
  links,
  children,
}: {
  name: string;
  links: { href: Route; label: string }[];
  children?: ReactNode;
}) {
  const { text } = useText();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={text.nav.menu}
        className="flex h-12 cursor-pointer items-center gap-3 rounded-full border bg-background pr-2 pl-3.5 transition-shadow duration-200 ease-standard hover:shadow-raised aria-expanded:shadow-raised"
      >
        <MenuIcon className="size-4.5" aria-hidden="true" />
        <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
          {name.trim().charAt(0).toUpperCase() || "•"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        {links.map(({ href, label }) => (
          <DropdownMenuItem
            key={href}
            className="min-h-11 rounded-none px-4 text-sm"
            onClick={() => router.push(href)}
          >
            {label}
          </DropdownMenuItem>
        ))}
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
