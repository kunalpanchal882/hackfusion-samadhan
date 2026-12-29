import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Activity } from "@/features/admin/components/activity";
import { toActivityView } from "@/features/admin/queries";
import { requireStaff } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage(props: PageProps<"/admin/activity">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Log {...props} />
    </Suspense>
  );
}

async function Log({ searchParams }: PageProps<"/admin/activity">) {
  await requireStaff("/admin/activity", ["ADMIN"]);
  const { show, cursor } = await searchParams;
  return (
    <PageFrame>
      <Activity
        view={toActivityView(show)}
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
