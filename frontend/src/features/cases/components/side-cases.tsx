"use client";

import type { CaseStatus } from "@hackfusion/shared";
import { usePathname } from "next/navigation";
import { SideLink } from "@/components/layout/side-link";
import { STATUS_ICONS } from "@/components/status-badge";
import { useText } from "@/lib/i18n/text-provider";

export interface SideCase {
  id: string;
  status: CaseStatus;
  title: string;
}

/** The latest complaints, one click away on every page. */
export function SideCases({ items }: { items: SideCase[] }) {
  const { text } = useText();
  const pathname = usePathname();
  return (
    <ul className="grid gap-0.5">
      {items.map(({ id, status, title }) => (
        <li key={id}>
          <SideLink
            href={`/complaints/${id}`}
            Icon={STATUS_ICONS[status]}
            active={pathname === `/complaints/${id}`}
          >
            {title}
            <span className="sr-only">, {text.status[status]}</span>
          </SideLink>
        </li>
      ))}
    </ul>
  );
}
