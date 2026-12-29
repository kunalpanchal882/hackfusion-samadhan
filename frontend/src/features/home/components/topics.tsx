import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import type { Text } from "@/lib/i18n/messages/en";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** Each topic borrows the drawing of its policy group. The colour helps to find it again. */
const TOPICS: { id: keyof Text["topics"]; group: string; color: string }[] = [
  { id: "roads", group: "Roads", color: "bg-topic-roads" },
  { id: "water", group: "Water", color: "bg-topic-water" },
  { id: "waste", group: "Waste", color: "bg-topic-waste" },
  { id: "drains", group: "Drainage", color: "bg-topic-drains" },
  { id: "lights", group: "Lighting", color: "bg-topic-lights" },
  { id: "health", group: "Health", color: "bg-topic-health" },
  { id: "schools", group: "Schools", color: "bg-topic-schools" },
  { id: "ration", group: "Ration", color: "bg-topic-ration" },
];

/** For people who would rather point than write. */
export async function Topics() {
  const { text } = await getText();
  return (
    <section>
      <h2 className="text-xl font-semibold">{text.home.topics}</h2>
      <ul className="stagger-in mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {TOPICS.map(({ id, group, color }) => (
          <li key={id}>
            <Link
              href={{ pathname: "/report", query: { topic: id } }}
              className={cn(
                "flex min-h-28 flex-col justify-between gap-4 rounded-2xl p-4 text-white transition-[box-shadow,transform] duration-200 ease-standard hover:shadow-raised active:scale-[0.98] md:min-h-32 md:p-5",
                color,
              )}
            >
              <CategoryIcon group={group} className="size-9" />
              <span className="text-lg leading-tight font-semibold">
                {text.topics[id].label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
