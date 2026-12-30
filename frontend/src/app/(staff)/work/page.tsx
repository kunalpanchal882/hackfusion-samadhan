import type { Metadata } from "next";
import { Suspense } from "react";
import { PlainFrame } from "@/components/layout/plain-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SplitView } from "@/components/layout/split-view";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { MyTasks } from "@/features/casework/components/my-tasks";
import { SeniorDesk } from "@/features/casework/components/senior-desk";
import { Team } from "@/features/casework/components/team";
import { TransfersToDecide } from "@/features/casework/components/transfers-to-decide";
import { listTasks } from "@/features/casework/queries";
import { byUrgency, toTaskFilter } from "@/features/casework/task-filter";
import { PlansToAnswer } from "@/features/plans/components/plans-to-answer";
import { VotesToCast } from "@/features/reveals/components/votes-to-cast";
import { isPhone } from "@/lib/device";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { CaseBeside } from "./_components/case-beside";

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
  const [query, { text }, tasks, phone] = await Promise.all([
    searchParams,
    getText(),
    listTasks(),
    isPhone(),
  ]);
  const filter = toTaskFilter(query.show);
  const first = phone ? undefined : byUrgency(tasks, filter)[0]?.grievanceId;
  const openCase = typeof query.case === "string" ? query.case : first;
  return (
    <PlainFrame
      title={fill(text.staff.today.welcome, { name: user.name ?? text.staff.roles[user.role] })}
      note={text.staff.roles[user.role]}
    >
      <SplitView
        label={text.staff.nav.cases}
        list={
          <div className="grid grid-cols-1 gap-8">
            {user.role === "SENIOR_OFFICER" && <SeniorDesk viewer={user} openCase={openCase} />}
            <TransfersToDecide tasks={tasks} viewer={user} />
            {user.role === "SUPERVISOR" && (
              <>
                <PlansToAnswer openCase={openCase} />
                <VotesToCast />
                <Team />
              </>
            )}
            <MyTasks tasks={tasks} viewer={user} filter={filter} openCase={openCase} />
          </div>
        }
      >
        <CaseBeside id={openCase} viewer={user} />
      </SplitView>
    </PlainFrame>
  );
}
