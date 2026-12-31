import { LayoutGridIcon, Table2Icon } from "lucide-react";
import Link from "next/link";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

export async function CaseViewSwitch({ query, base = "/work/cases" }: {
  query: Record<string, string>;
  base?: "/work/cases" | "/complaints";
}) {
  const { text } = await getText();
  return (
    <nav aria-label={text.cases.viewLabel} className={cn(
      "w-fit shrink-0 rounded-full bg-card shadow-soft",
      base === "/complaints" ? "inline-flex p-1" : "hidden md:inline-flex",
    )}>
      {(["table", "cards"] as const).map((view) => {
        const Icon = view === "table" ? Table2Icon : LayoutGridIcon;
        const selected = view === (query.view ?? "table");
        return (
          <Link
            key={view}
            href={{ pathname: base, query: { ...query, view } }}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium",
              selected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {text.cases[view]}
          </Link>
        );
      })}
    </nav>
  );
}
