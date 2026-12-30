"use client";

import { useState } from "react";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { type Bubble, type QuietPlace, MAP_HEIGHT, MAP_WIDTH } from "../bubbles";
import { BubbleTooltip } from "./bubble-tooltip";
import { QuietDot } from "./quiet-dot";

/** The list beside the map holds the same numbers for people who cannot point at a circle. */
export function BubbleMap({
  bubbles,
  quiet,
}: {
  bubbles: Bubble[];
  quiet: QuietPlace[];
}) {
  const { text, language } = useText();
  const { map } = text.staff;
  const [shown, setShown] = useState<Bubble | null>(null);
  const summary = (bubble: Bubble) =>
    `${map.problems}: ${bubble.problems}, ${map.open}: ${bubble.open}, ${map.overdue}: ${bubble.overdue}`;
  return (
    <figure className="relative rounded-2xl bg-card shadow-soft">
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="group"
        aria-label={map.title}
        className="w-full"
      >
        {quiet.map((place) => (
          <QuietDot key={place.taluka} place={place} />
        ))}
        {bubbles.map((bubble) => (
          <g
            key={bubble.taluka}
            tabIndex={0}
            role="img"
            aria-label={`${policyText(bubble.taluka, language)}. ${summary(bubble)}`}
            className="group cursor-default outline-none"
            onPointerEnter={() => setShown(bubble)}
            onPointerLeave={() => setShown(null)}
            onFocus={() => setShown(bubble)}
            onBlur={() => setShown(null)}
          >
            {/* Easier to hit than a small circle. */}
            <circle cx={bubble.x} cy={bubble.y} r={Math.max(22, bubble.radius)} fill="transparent" />
            <circle
              cx={bubble.x}
              cy={bubble.y}
              r={bubble.radius}
              className="fill-chart-1/25 stroke-brand stroke-1 transition-[stroke-width] duration-200 group-hover:stroke-2 group-focus-visible:stroke-3"
            />
            {bubble.overdue > 0 && (
              <circle
                cx={bubble.x}
                cy={bubble.y}
                r={bubble.overdueRadius}
                className="fill-chart-2"
              />
            )}
            {/* The number, for circles with room for it. */}
            {bubble.radius >= 12 && (
              <text
                x={bubble.x}
                y={bubble.y + 5}
                textAnchor="middle"
                className="fill-foreground stroke-card text-sm font-semibold [paint-order:stroke] [stroke-width:3px]"
              >
                {bubble.problems}
              </text>
            )}
            <text
              x={bubble.x}
              y={bubble.y + bubble.radius + 13}
              textAnchor="middle"
              className="fill-foreground stroke-card text-xs font-medium [paint-order:stroke] [stroke-width:3px]"
            >
              {policyText(bubble.taluka, language)}
            </text>
          </g>
        ))}
      </svg>
      {shown && <BubbleTooltip bubble={shown} />}
      <figcaption className="px-5 pb-4 text-sm text-muted-foreground">
        {map.legend} {map.text}
      </figcaption>
    </figure>
  );
}
