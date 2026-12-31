"use client";

import type { CaseStatus } from "@hackfusion/shared";
import { usePathname } from "next/navigation";
import { SideLink } from "@/components/layout/side-link";
import { STATUS_ICONS } from "@/components/status-badge";
import { attentionFirst } from "../attention-order";
import { useText } from "@/lib/i18n/text-provider";

export interface SideCase {
  id: string;
  status: CaseStatus;
  title: string;
  place: string | null;
}

/** The latest complaints, one click away on every page. */
export function SideCases({ items }: { items: SideCase[] }) {
  const { text } = useText();
  const pathname = usePathname();
  return (
    <ul className="grid grid-cols-1 gap-0.5">
      {attentionFirst(items).map(({ id, status, title, place }) => (
        <li key={id}>
          <SideLink
            href={`/complaints/${id}`}
            Icon={STATUS_ICONS[status]}
            active={pathname === `/complaints/${id}`}
            note={[place, text.status[status]].filter(Boolean).join(" · ")}
          >
            {title}
          </SideLink>
        </li>
      ))}
    </ul>
  );
}
