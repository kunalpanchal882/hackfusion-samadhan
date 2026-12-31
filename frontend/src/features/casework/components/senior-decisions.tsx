import type { DepartmentTask, EscalatedCase } from "@hackfusion/shared";
import { ArrowLeftRightIcon, ScaleIcon } from "lucide-react";
import type { ListPlace } from "@/components/case-row-link";
import { EmptyPanel } from "@/components/empty-panel";
import { getText } from "@/lib/i18n/server";
import type { Viewer } from "../task-access";
import { DecideNow } from "./decide-now";
import { TaskGrid } from "./task-grid";

export async function SeniorDecisions({ cases, stopped, transfers, viewer, list }: {
  cases: EscalatedCase[];
  stopped: DepartmentTask[];
  transfers: DepartmentTask[];
  viewer: Viewer;
  list: ListPlace;
}) {
  const { today } = (await getText()).text.staff;
  if (!cases.length && !stopped.length && !transfers.length) {
    return <EmptyPanel Icon={ScaleIcon} illustration="work" title={today.noDecisions} />;
  }
  return (
    <div className="grid min-w-0 gap-5">
      {stopped.length > 0 && (
        <section className="grid min-w-0 gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ArrowLeftRightIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            {today.stopped}
          </h2>
          <p className="text-sm text-muted-foreground">{today.stoppedText}</p>
          <TaskGrid tasks={stopped} viewer={viewer} list={list} />
        </section>
      )}
      <DecideNow cases={cases} list={list} />
      {transfers.length > 0 && (
        <section className="grid min-w-0 gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ArrowLeftRightIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            {today.transfers}
          </h2>
          <TaskGrid tasks={transfers} viewer={viewer} list={list} />
        </section>
      )}
    </div>
  );
}
