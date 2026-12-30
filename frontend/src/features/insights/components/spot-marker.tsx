"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import type { Spot } from "../map-areas";
import { CountList } from "./count-list";
import { MapName } from "./map-name";
import { ProblemCircle } from "./problem-circle";

/** The close view: one circle per village, with its numbers on hover, tap or focus. */
export function SpotMarker({
  spot,
  most,
  onCloser,
}: {
  spot: Spot;
  most: number;
  onCloser: () => void;
}) {
  const { text, language } = useText();
  const { map } = text.staff;
  const { taluka, localities, problems, overdue, atVillage } = spot;
  const talukaName = policyText(taluka, language);
  const [first = talukaName, ...others] = localities;
  const name = others.length > 0 ? `${first} +${others.length}` : first;
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={100}
        aria-label={`${name}. ${map.problems}: ${problems}, ${map.overdue}: ${overdue}`}
        className="group grid min-h-11 min-w-11 cursor-pointer place-content-center justify-items-center gap-1 outline-none"
      >
        <ProblemCircle
          problems={problems}
          overdue={overdue}
          most={most}
          approximate={!atVillage}
        />
        <MapName>{name}</MapName>
      </PopoverTrigger>
      <PopoverContent className="w-64 gap-3 rounded-xl p-4">
        <div>
          <PopoverTitle className="text-base font-semibold">
            {localities.join(", ") || talukaName}
          </PopoverTitle>
          {localities.length > 0 && <p className="text-muted-foreground">{talukaName}</p>}
          {!atVillage && <p className="mt-1 text-muted-foreground">{map.approximate}</p>}
        </div>
        <CountList counts={spot} />
        {atVillage && others.length > 0 && (
          <Button variant="secondary" size="compact" onClick={onCloser}>
            {map.zoomIn}
          </Button>
        )}
        <Link
          href={{
            pathname: "/work/cases",
            query: { filter: "all", search: localities.length === 1 ? first : taluka },
          }}
          className="font-medium text-primary underline underline-offset-4"
        >
          {map.showCases}
        </Link>
      </PopoverContent>
    </Popover>
  );
}
