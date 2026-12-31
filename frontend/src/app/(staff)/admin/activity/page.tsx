import { ActivityIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Activity } from "@/features/admin/components/activity";
import { toActivityView } from "@/features/admin/queries";
import { requireStaff } from "@/features/auth/queries";
import { getText } from "@/lib/i18n/server";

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
  const [{ show, cursor }, { text }] = await Promise.all([searchParams, getText()]);
  return (
    <PageFrame Icon={ActivityIcon} title={text.staff.admin.activityTitle}>
      <Activity
        view={toActivityView(show)}
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
