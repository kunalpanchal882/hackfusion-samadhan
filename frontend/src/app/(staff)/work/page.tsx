import { ClipboardListIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PlainFrame } from "@/components/layout/plain-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SplitView } from "@/components/layout/split-view";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { MyTasks } from "@/features/casework/components/my-tasks";
import { Team } from "@/features/casework/components/team";
import { TransfersToDecide } from "@/features/casework/components/transfers-to-decide";
import { getSeniorOverview, listTasks } from "@/features/casework/queries";
import { byUrgency, toTaskFilter } from "@/features/casework/task-filter";
import { PlansToAnswer } from "@/features/plans/components/plans-to-answer";
import { listPlans } from "@/features/plans/queries";
import { VotesToCast } from "@/features/reveals/components/votes-to-cast";
import { isPhone } from "@/lib/device";
import { getText } from "@/lib/i18n/server";
import { CaseBeside } from "./_components/case-beside";
import { SeniorWork } from "./_components/senior-work";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage(props: PageProps<"/work">) {
  return (
    <Suspense fallback={<PageSkeleton split />}>
      <Today {...props} />
    </Suspense>
  );
}

async function Today({ searchParams }: PageProps<"/work">) {
  const user = await requireStaff("/work", CASE_ROLES);
  const [query, { text }, tasks, phone, overview, plans] = await Promise.all([
    searchParams,
    getText(),
    listTasks(),
    isPhone(),
    user.role === "SENIOR_OFFICER" ? getSeniorOverview() : null,
    user.role === "SUPERVISOR" ? listPlans() : [],
  ]);
  if (overview) {
    return <SeniorWork viewer={user} name={user.name} overview={overview} tasks={tasks} phone={phone} query={query} />;
  }
  const filter = toTaskFilter(query.show);
  const decision = filter === "all"
    ? plans[0]?.id
    : undefined;
  const first = decision ?? byUrgency(tasks, filter, true)[0]?.grievanceId;
  const openCase = typeof query.case === "string" ? query.case : phone ? undefined : first;
  const queue = <MyTasks tasks={tasks} viewer={user} filter={filter} openCase={openCase} />;
  const { today, nav } = text.staff;
  const title = user.role === "SUPERVISOR" ? today.teamTitle : nav.today;
  return (
    <PlainFrame
      Icon={ClipboardListIcon}
      title={title}
      note={user.name ?? text.staff.roles[user.role]}
    >
      <SplitView
        label={text.staff.nav.cases}
        list={
          <div key={filter} className="grid grid-cols-1 gap-6">
            {filter !== "all" && queue}
            <TransfersToDecide tasks={tasks} viewer={user} />
            {user.role === "SUPERVISOR" && (
              <>
                <PlansToAnswer openCase={openCase} />
                <VotesToCast />
              </>
            )}
            {filter === "all" && queue}
            {user.role === "SUPERVISOR" && <Team />}
          </div>
        }
      >
        {(openCase || first) && <CaseBeside id={openCase} viewer={user} />}
      </SplitView>
    </PlainFrame>
  );
}
