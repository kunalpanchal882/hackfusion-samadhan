import Link from "next/link";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { type CaseFilter, FILTERS } from "../queries";

export async function CaseFilters({ active }: { active: CaseFilter }) {
  const { text } = await getText();
  return (
    <nav
      aria-label={text.cases.title}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
    >
      {FILTERS.map((filter) => (
        <Link
          key={filter}
          href={{ pathname: "/complaints", query: { filter } }}
          aria-current={filter === active ? "page" : undefined}
          className={cn(
            "flex min-h-11 shrink-0 items-center rounded-full border px-5 text-sm font-medium transition-colors duration-200",
            filter === active
              ? "border-foreground bg-foreground text-background"
              : "hover:border-foreground",
          )}
        >
          {text.cases.filters[filter]}
        </Link>
      ))}
    </nav>
  );
}
