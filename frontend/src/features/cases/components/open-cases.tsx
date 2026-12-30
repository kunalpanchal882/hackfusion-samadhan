import { TextLink } from "@/components/text-link";
import { getText } from "@/lib/i18n/server";
import { type CaseFilter, listCases } from "../queries";
import { CaseCard } from "./case-card";

const SHOWN = 3;

/** The first few complaints of one kind, or nothing. */
export async function OpenCases({ title, filter }: { title: string; filter: CaseFilter }) {
  const [{ text }, { items }] = await Promise.all([
    getText(),
    listCases({ filter, limit: SHOWN }),
  ]);
  if (items.length === 0) return null;
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-medium">{title}</h2>
        <TextLink href="/complaints">{text.home.seeAll}</TextLink>
      </div>
      <ul className="stagger-in mt-2 grid gap-3">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
