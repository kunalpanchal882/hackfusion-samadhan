"use client";

import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import type { QuietPlace } from "../bubbles";

export function QuietDot({ place: { taluka, x, y } }: { place: QuietPlace }) {
  const { language } = useText();
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={3} className="fill-chart-4" />
      <text
        x={x}
        y={y + 16}
        textAnchor="middle"
        className="fill-muted-foreground text-xs"
      >
        {policyText(taluka, language)}
      </text>
    </g>
  );
}
