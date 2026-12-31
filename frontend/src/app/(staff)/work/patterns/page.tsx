import { WorkflowIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { HotspotList } from "@/features/patterns/components/hotspot-list";
import { IncidentList } from "@/features/patterns/components/incident-list";
import { MatchList } from "@/features/patterns/components/match-list";
import { toHotspotStatus } from "@/features/patterns/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Patterns" };

export default function PatternsPage(props: PageProps<"/work/patterns">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Patterns {...props} />
    </Suspense>
  );
}

async function Patterns({ searchParams }: PageProps<"/work/patterns">) {
  const { role } = await requireStaff("/work/patterns", CASE_ROLES);
  const [{ status }, { text }] = await Promise.all([searchParams, getText()]);
  return (
    <PageFrame Icon={WorkflowIcon} title={text.staff.patterns.title} className="grid grid-cols-1 gap-6">
      <MatchList />
      <HotspotList
        status={toHotspotStatus(status)}
        canDecide={role !== "OFFICER"}
        canScan={role === "SENIOR_OFFICER"}
      />
      <IncidentList />
    </PageFrame>
  );
}
