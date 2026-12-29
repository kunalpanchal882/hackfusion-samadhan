import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { MyTasks } from "@/features/casework/components/my-tasks";
import { SeniorDesk } from "@/features/casework/components/senior-desk";
import { Team } from "@/features/casework/components/team";
import { TransfersToDecide } from "@/features/casework/components/transfers-to-decide";
import { listTasks } from "@/features/casework/queries";
import { toTaskFilter } from "@/features/casework/task-filter";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage(props: PageProps<"/work">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Today {...props} />
    </Suspense>
  );
}

async function Today({ searchParams }: PageProps<"/work">) {
  const user = await requireStaff("/work", CASE_ROLES);
  const [{ show }, { text }, tasks] = await Promise.all([
    searchParams,
    getText(),
    listTasks(),
  ]);
  return (
    <PageFrame className="grid grid-cols-1 gap-12">
      <h1 className="text-3xl font-bold">
        {fill(text.staff.today.welcome, { name: user.name ?? text.staff.roles[user.role] })}
      </h1>
      {user.role === "SENIOR_OFFICER" && <SeniorDesk viewer={user} />}
      <TransfersToDecide tasks={tasks} viewer={user} />
      <MyTasks tasks={tasks} viewer={user} filter={toTaskFilter(show)} />
      {user.role === "SUPERVISOR" && <Team />}
    </PageFrame>
  );
}
