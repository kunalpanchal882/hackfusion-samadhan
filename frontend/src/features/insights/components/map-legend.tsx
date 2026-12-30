"use client";

import { useText } from "@/lib/i18n/text-provider";
import { ProblemCircle } from "./problem-circle";

const SHADES = ["bg-chart-1/15", "bg-chart-1/30", "bg-chart-1/50"];

export function MapLegend() {
  const { legend, text } = useText().text.staff.map;
  return (
    <figcaption className="grid gap-3 text-sm text-muted-foreground">
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="flex overflow-hidden rounded-sm border">
            {SHADES.map((shade) => (
              <span key={shade} className={`h-4 w-5 ${shade}`} />
            ))}
          </span>
          {legend.shade}
        </li>
        <li className="flex items-center gap-3">
          <span aria-hidden="true">
            <ProblemCircle problems={5} overdue={2} most={20} />
          </span>
          {legend.circle}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true">
            <ProblemCircle problems={1} overdue={0} most={4} approximate />
          </span>
          {legend.approximate}
        </li>
      </ul>
      <p>{text}</p>
    </figcaption>
  );
}
