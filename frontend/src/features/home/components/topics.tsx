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

/** For people who would rather point than write. */
export async function Topics() {
  const { text } = await getText();
  return (
    <nav aria-label={text.home.topics}>
      <ul className="stagger-in flex flex-wrap justify-center gap-2">
        {TOPICS.map(({ id, group }) => (
          <li key={id}>
            <Link
              href={{ pathname: "/report", query: { topic: id } }}
              className="flex min-h-11 items-center gap-2 rounded-full bg-card/80 px-4 text-sm font-medium shadow-soft transition-colors duration-200 hover:bg-brand-tint"
            >
              <CategoryIcon group={group} className="size-5 text-primary" />
              {text.topics[id].label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
