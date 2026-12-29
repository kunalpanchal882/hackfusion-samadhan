import Link from "next/link";
import { getText } from "@/lib/i18n/server";
import { listCases } from "../queries";
import { CaseCard } from "./case-card";

export async function RecentCases() {
  const [{ text }, { items }] = await Promise.all([getText(), listCases({ filter: "all", limit: 4 })]);
  if (items.length === 0) return null;
  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{text.home.recent}</h2>
        <Link
          href="/complaints"
          className="flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          {text.home.seeAll}
        </Link>
      </div>
      <ul className="stagger-in mt-4 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
