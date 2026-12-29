import type { Metadata } from "next";
import { MapPinIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { toBubbles, toQuietPlaces } from "@/features/insights/bubbles";
import { AreaTable } from "@/features/insights/components/area-table";
import { BubbleMap } from "@/features/insights/components/bubble-map";
import { MapFilters } from "@/features/insights/components/map-filters";
import { getMap, toMapQuery } from "@/features/insights/queries";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Map" };

export default function MapPage(props: PageProps<"/work/map">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProblemMap {...props} />
    </Suspense>
  );
}

async function ProblemMap({ searchParams }: PageProps<"/work/map">) {
  await requireStaff("/work/map", CASE_ROLES);
  const query = toMapQuery(await searchParams);
  const [{ text }, result] = await Promise.all([getText(), getMap(query)]);
  const { map } = text.staff;
  const { areas, protectedCases } = result;
  return (
    <PageFrame className="grid grid-cols-1 gap-8">
      <h1 className="text-3xl font-bold">{map.title}</h1>
      <MapFilters query={query} />
      {areas.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
          <BubbleMap bubbles={toBubbles(areas)} quiet={toQuietPlaces(result)} />
          <section>
            <h2 className="mb-3 text-xl font-semibold">{map.list}</h2>
            <AreaTable areas={areas} />
          </section>
        </div>
      ) : (
        <EmptyPanel Icon={MapPinIcon} title={map.none} />
      )}
      {protectedCases !== null && protectedCases > 0 && (
        <p className="text-sm text-muted-foreground">
          {fill(map.protected, { count: String(protectedCases) })}
        </p>
      )}
    </PageFrame>
  );
}
