"use client";

import { ChevronsUpDownIcon, UserRoundIcon } from "lucide-react";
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

/** Opens from an icon in the header, or from the person's card in the side menu. */
export function AccountMenu({
  name,
  note,
  card = false,
  links,
  children,
}: {
  name: string;
  /** Under the name on the card. */
  note?: string;
  card?: boolean;
  links: { href: Route; label: string }[];
  children?: ReactNode;
}) {
  const { text } = useText();
  const router = useRouter();
  return (
    <DropdownMenu>
      {card ? (
        <DropdownMenuTrigger className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2 text-left transition-colors duration-200 hover:bg-card/50">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-medium text-primary-foreground"
          >
            {name.trim().charAt(0).toUpperCase() || "•"}
          </span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-medium">{name || text.nav.profile}</span>
            {note && <span className="block truncate text-muted-foreground">{note}</span>}
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">{text.nav.menu}</span>
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          aria-label={text.nav.menu}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-muted aria-expanded:bg-muted lg:hidden"
        >
          <UserRoundIcon className="size-5" aria-hidden="true" />
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent align={card ? "start" : "end"} sideOffset={8} className="w-60">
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
