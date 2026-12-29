import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import type { Text } from "@/lib/i18n/messages/en";
import { getText } from "@/lib/i18n/server";

/** Each topic borrows the drawing of its policy group. */
const TOPICS: { id: keyof Text["topics"]; group: string }[] = [
  { id: "roads", group: "Roads" },
  { id: "water", group: "Water" },
  { id: "waste", group: "Waste" },
  { id: "drains", group: "Drainage" },
  { id: "lights", group: "Lighting" },
  { id: "health", group: "Health" },
  { id: "schools", group: "Schools" },
  { id: "ration", group: "Ration" },
];

/** A strip that scrolls sideways on phones, with the next card peeking in. */
export async function Topics() {
  const { text } = await getText();
  return (
    <section>
      <h2 className="text-xl font-semibold">{text.home.topics}</h2>
      <ul className="stagger-in -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-x-4 md:gap-y-8 md:overflow-visible md:px-0 xl:grid-cols-8">
        {TOPICS.map(({ id, group }) => (
          <li key={id} className="w-36 shrink-0 snap-start md:w-auto">
            <Link
              href={{ pathname: "/report", query: { topic: id } }}
              className="group block rounded-xl outline-offset-4"
            >
              <span className="flex aspect-square items-center justify-center rounded-xl bg-muted">
                <CategoryIcon
                  group={group}
                  className="size-14 transition-transform duration-500 ease-enter group-hover:scale-110"
                />
              </span>
              <span className="mt-3 block text-sm font-semibold">
                {text.topics[id].label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
