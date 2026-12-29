import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Connections } from "@/features/admin/components/connections";
import { DemoClock } from "@/features/admin/components/demo-clock";
import { requireStaff } from "@/features/auth/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Overview" };

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireStaff("/admin", ["ADMIN"]);
  const { text } = await getText();
  return (
    <PageFrame className="grid grid-cols-1 gap-10">
      <h1 className="text-3xl font-bold">{text.staff.admin.title}</h1>
      <Connections />
      <DemoClock />
    </PageFrame>
  );
}
