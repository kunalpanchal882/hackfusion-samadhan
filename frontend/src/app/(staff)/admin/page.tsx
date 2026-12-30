import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Connections } from "@/features/admin/components/connections";
import { DemoClock } from "@/features/admin/components/demo-clock";
import { Problems } from "@/features/admin/components/problems";
import { WhatsAppAccount } from "@/features/admin/components/whatsapp-account";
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
    <PageFrame title={text.staff.admin.title} className="grid grid-cols-1 gap-10">
      <Problems />
      <WhatsAppAccount />
      <DemoClock />
      <Connections />
    </PageFrame>
  );
}
