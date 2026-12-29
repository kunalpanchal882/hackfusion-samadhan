"use client";

import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { type Bubble, MAP_HEIGHT, MAP_WIDTH } from "../bubbles";

/** Follows the circle, and stays inside the map at its edges. */
export function BubbleTooltip({ bubble }: { bubble: Bubble }) {
  const { text, language } = useText();
  const { map } = text.staff;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 rounded-xl bg-background p-3 text-sm shadow-raised"
      style={{
        left: `clamp(5.5rem, ${(bubble.x / MAP_WIDTH) * 100}%, calc(100% - 5.5rem))`,
        top: `${((bubble.y + bubble.radius + 18) / MAP_HEIGHT) * 100}%`,
      }}
    >
      <p className="font-semibold">{policyText(bubble.taluka, language)}</p>
      {[
        [map.problems, bubble.problems],
        [map.open, bubble.open],
        [map.overdue, bubble.overdue],
      ].map(([label, value]) => (
        <p key={label} className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">{label}</span>
          {value}
        </p>
      ))}
    </div>
  );
}
