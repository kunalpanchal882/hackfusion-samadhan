import { MapPinIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { MapFilters } from "@/features/insights/components/map-filters";
import { ProblemMap } from "@/features/insights/components/problem-map";
import { getMap, toMapQuery } from "@/features/insights/queries";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Map" };

export default function MapPage(props: PageProps<"/work/map">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MapWithFilters {...props} />
    </Suspense>
  );
}

async function MapWithFilters({ searchParams }: PageProps<"/work/map">) {
  await requireStaff("/work/map", STAFF_ROLES);
  const query = toMapQuery(await searchParams);
  const [{ text }, result] = await Promise.all([getText(), getMap(query)]);
  const { map } = text.staff;
  const { protectedCases } = result;
  return (
    <PageFrame Icon={MapPinIcon} title={map.title} className="grid grid-cols-1 gap-4">
      <MapFilters query={query} />
      <ProblemMap result={result} />
      {protectedCases !== null && protectedCases > 0 && (
        <p className="text-sm text-muted-foreground">
          {fill(map.protected, { count: String(protectedCases) })}
        </p>
      )}
    </PageFrame>
  );
}
