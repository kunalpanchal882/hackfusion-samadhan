"use client";

import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import type { TalukaPoint } from "../map-areas";
import { MapName } from "./map-name";
import { ProblemCircle } from "./problem-circle";

/** The far view: one circle per taluka. Choosing it brings the villages closer. */
export function TalukaMarker({
  point: { taluka, problems, open, overdue },
  most,
  onChoose,
}: {
  point: TalukaPoint;
  most: number;
  onChoose: (taluka: string) => void;
}) {
  const { text, language } = useText();
  const { map } = text.staff;
  const name = policyText(taluka, language);
  return (
    <button
      type="button"
      onClick={() => onChoose(taluka)}
      aria-label={`${fill(map.zoomTo, { place: name })}. ${map.problems}: ${problems}, ${map.open}: ${open}, ${map.overdue}: ${overdue}`}
      className="group grid min-h-11 min-w-11 cursor-pointer place-content-center justify-items-center gap-1 outline-none"
    >
      {problems > 0 && <ProblemCircle problems={problems} overdue={overdue} most={most} />}
      <span className={cn("grid", problems === 0 && "max-md:hidden")}>
        <MapName>{name}</MapName>
      </span>
    </button>
  );
}
