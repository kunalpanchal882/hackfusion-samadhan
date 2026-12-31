"use client";

import type { MapResult } from "@hackfusion/shared";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";
import { Button } from "@/components/ui/button";
import { countAll, toTalukas } from "../map-areas";
import { AreaTable } from "./area-table";
import { CountList } from "./count-list";
import { MapLegend } from "./map-legend";

const MapCanvas = dynamic(() => import("./map-canvas"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-2xl" />,
});

/** The map and its numbers. The list holds the same facts for people who cannot use a map. */
export function ProblemMap({ result }: { result: MapResult }) {
  const { text, language } = useText();
  const { map } = text.staff;
  const [chosen, setChosen] = useState<string | null>(null);
  const talukas = useMemo(() => toTalukas(result), [result]);
  const areas = result.areas.filter(({ taluka }) => !chosen || taluka === chosen);
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <figure className="grid grid-cols-1 gap-3 rounded-2xl bg-card p-3 shadow-soft">
        <div className="h-88 md:h-120">
          <MapCanvas talukas={talukas} areas={result.areas} chosen={chosen} onChoose={setChosen} />
        </div>
        <MapLegend />
      </figure>
      <section className="grid grid-cols-1 gap-4 rounded-2xl bg-card p-4 shadow-soft">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 aria-live="polite" className="text-xl font-medium">
            {chosen ? policyText(chosen, language) : map.district}
          </h2>
          {chosen && (
            <Button variant="outline" size="compact" onClick={() => setChosen(null)}>
              {map.district}
            </Button>
          )}
        </div>
        {areas.length > 0 ? (
          <>
            <CountList counts={countAll(areas)} />
            <AreaTable areas={areas} />
          </>
        ) : (
          <p className="text-muted-foreground">{chosen ? map.noneHere : map.none}</p>
        )}
      </section>
    </div>
  );
}
