import type { DepartmentTask, SeniorOfficerOverview } from "@hackfusion/shared";
import { Building2Icon, ClipboardListIcon, ScaleIcon } from "lucide-react";
import Link from "next/link";
import { PlainFrame } from "@/components/layout/plain-frame";
import { Panel } from "@/components/layout/panel";
import { SplitView } from "@/components/layout/split-view";
import { DepartmentWorkload } from "@/features/casework/components/department-workload";
import { MyTasks } from "@/features/casework/components/my-tasks";
import { SeniorDecisions } from "@/features/casework/components/senior-decisions";
import { decisionQueue } from "@/features/casework/decision-queue";
import { transferToDecide, type Viewer } from "@/features/casework/task-access";
import { byUrgency, toTaskFilter } from "@/features/casework/task-filter";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { CaseBeside } from "./case-beside";

type Area = "decisions" | "tasks" | "departments";

export async function SeniorWork({ viewer, name, overview, tasks, phone, query }: {
  viewer: Viewer;
  name: string | null;
  overview: SeniorOfficerOverview;
  tasks: DepartmentTask[];
  phone: boolean;
  query: Record<string, string | string[] | undefined>;
}) {
  const { text } = await getText();
  const { today, nav } = text.staff;
  const cases = decisionQueue(overview);
  const stopped = overview.stoppedTransfers;
  const stoppedIds = new Set(stopped.map(({ id }) => id));
  const transfers = tasks.filter((task) => !stoppedIds.has(task.id) && transferToDecide(viewer, task));
  const decisions = stopped.length + cases.length + transfers.length;
  const area = activeArea(query, decisions > 0);
  const filter = toTaskFilter(query.show);
  const defaultCase = area === "decisions"
    ? stopped[0]?.grievanceId ?? cases[0]?.id ?? transfers[0]?.grievanceId
    : byUrgency(tasks, filter, true)[0]?.grievanceId;
  const openCase = typeof query.case === "string" ? query.case : phone ? undefined : defaultCase;
  const list = { path: "/work" as const, query: { desk: area }, openCase };
  const tabs = [
    { id: "decisions", label: today.decisions, Icon: ScaleIcon, count: decisions },
    { id: "tasks", label: today.leading, Icon: ClipboardListIcon },
    { id: "departments", label: today.departments, Icon: Building2Icon },
  ] as const;

  return (
    <PlainFrame Icon={ClipboardListIcon} title={today.districtTitle}
      note={name ?? text.staff.roles[viewer.role]}>
      <nav aria-label={nav.today} className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-card p-1 shadow-soft">
        {tabs.map(({ id, label, Icon, ...info }) => (
          <Link
            key={id} href={{ pathname: "/work", query: { desk: id } }}
            aria-current={id === area ? "page" : undefined}
            className={cn("flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium",
              id === area ? "bg-brand-tint text-link" : "hover:bg-muted")}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
            {"count" in info && info.count > 0 && <span className="text-xs tabular-nums">{info.count}</span>}
          </Link>
        ))}
      </nav>
      {area === "departments" ? (
        <Panel className="min-h-0 flex-1 md:overflow-y-auto">
          <div className="mx-auto max-w-3xl"><DepartmentWorkload departments={overview.departments} /></div>
        </Panel>
      ) : (
        <SplitView key={area} label={nav.cases} list={area === "decisions" ? (
          <SeniorDecisions cases={cases} stopped={stopped} transfers={transfers} viewer={viewer} list={list} />
        ) : (
          <MyTasks tasks={tasks} viewer={viewer} filter={filter} openCase={openCase} />
        )}>
          {openCase && <CaseBeside id={openCase} viewer={viewer} />}
        </SplitView>
      )}
    </PlainFrame>
  );
}

function activeArea(query: Record<string, unknown>, hasDecisions: boolean): Area {
  if (query.desk === "decisions" || query.desk === "tasks" || query.desk === "departments") return query.desk;
  if (typeof query.show === "string") return "tasks";
  return hasDecisions || typeof query.case === "string" ? "decisions" : "tasks";
}
