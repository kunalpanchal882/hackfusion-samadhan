import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { homePath } from "@/features/auth/home-path";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { UpdateList } from "@/features/notifications/components/update-list";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Updates" };

export default function StaffUpdatesPage(props: PageProps<"/work/updates">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Updates {...props} />
    </Suspense>
  );
}

async function Updates({ searchParams }: PageProps<"/work/updates">) {
  const { role } = await requireStaff("/work/updates", STAFF_ROLES);
  const [{ cursor }, { text }] = await Promise.all([searchParams, getText()]);
  return (
    <PageFrame title={text.updates.title} narrow>
      <UpdateList
        path="/work/updates"
        // Admins look after the system and cannot open cases.
        casePath={role === "ADMIN" ? null : "/work/cases"}
        fallback={homePath[role]}
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
