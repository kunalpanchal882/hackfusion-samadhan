import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { PeopleList } from "@/features/admin/components/people-list";
import { toStaffRole } from "@/features/admin/queries";
import { requireStaff } from "@/features/auth/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage(props: PageProps<"/admin/people">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <People {...props} />
    </Suspense>
  );
}

async function People({ searchParams }: PageProps<"/admin/people">) {
  const { id } = await requireStaff("/admin/people", ["ADMIN"]);
  const [{ role, cursor }, { text }] = await Promise.all([searchParams, getText()]);
  return (
    <PageFrame title={text.staff.admin.peopleTitle}>
      <PeopleList
        role={toStaffRole(role)}
        ownId={id}
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
