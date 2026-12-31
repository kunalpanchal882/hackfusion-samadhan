import { BookOpenCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { BrokenPolicyTest } from "@/features/admin/components/broken-policy";
import { CategoryTable } from "@/features/admin/components/category-table";
import { ImportPolicy } from "@/features/admin/components/import-policy";
import { PolicyHistory } from "@/features/admin/components/policy-history";
import { PolicyVersions } from "@/features/admin/components/policy-versions";
import { getPolicyLog } from "@/features/admin/queries";
import { requireStaff } from "@/features/auth/queries";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Policy" };

export default function PoliciesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Policies />
    </Suspense>
  );
}

async function Policies() {
  await requireStaff("/admin/policies", ["ADMIN"]);
  const [{ text, language }, { versions, imports }] = await Promise.all([getText(), getPolicyLog()]);
  const { admin } = text.staff;
  const active = versions.find(({ status }) => status === "ACTIVE");
  return (
    <PageFrame
      Icon={BookOpenCheckIcon}
      title={admin.policyTitle}
      className="grid grid-cols-1 items-start gap-x-6 gap-y-10 xl:grid-cols-5"
    >
      <div className="grid gap-5 xl:col-span-5">
        <div>
          <p className="text-3xl font-bold">{active?.id ?? "—"}</p>
          <p className="font-semibold">{admin.activeVersion}</p>
          {active?.activatedAt && (
            <p className="text-muted-foreground">
              {fill(admin.since, { date: formatDate(active.activatedAt, language, true) })}
            </p>
          )}
        </div>
        {active && <PolicyVersions active={active.id} />}
      </div>
      <div className="grid grid-cols-1 gap-10 xl:order-last xl:col-span-2">
        <ImportPolicy />
        <PolicyHistory imports={imports} />
        {active && (
          <details className="rounded-2xl bg-card p-4 shadow-soft">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">{text.common.demoTools}</summary>
            <BrokenPolicyTest active={active.id} />
          </details>
        )}
      </div>
      <div className="min-w-0 xl:col-span-3">
        <CategoryTable />
      </div>
    </PageFrame>
  );
}
