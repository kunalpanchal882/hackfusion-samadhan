import Link from "next/link";
import { getText } from "@/lib/i18n/server";
import { listCases } from "../queries";
import { CaseCard } from "./case-card";

const SHOWN = 2;

/** The ones waiting for the citizen's answer come first. */
export async function OpenCases() {
  const [{ text }, toConfirm, open] = await Promise.all([
    getText(),
    listCases({ filter: "resolved", limit: SHOWN }),
    listCases({ filter: "open", limit: SHOWN }),
  ]);
  const items = [...toConfirm.items, ...open.items].slice(0, SHOWN);
  if (items.length === 0) return null;
  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{text.home.recent}</h2>
        <Link
          href="/complaints"
          className="flex min-h-11 shrink-0 items-center font-medium text-primary underline underline-offset-4"
        >
          {text.home.seeAll}
        </Link>
      </div>
      <ul className="mt-3 grid gap-4 lg:grid-flow-col lg:auto-cols-fr">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
