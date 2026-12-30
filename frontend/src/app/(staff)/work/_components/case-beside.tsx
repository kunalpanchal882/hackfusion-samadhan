import { MousePointerClickIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { TextLink } from "@/components/text-link";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseHeader } from "@/features/cases/components/case-header";
import { getCase } from "@/features/cases/queries";
import { CaseDesk } from "@/features/casework/components/case-desk";
import { getCaseTasks } from "@/features/casework/queries";
import type { Viewer } from "@/features/casework/task-access";
import { getText } from "@/lib/i18n/server";
import { StaffCase } from "./staff-case";

/** The case that is open next to a list. */
export async function CaseBeside({ id, viewer }: { id?: string; viewer: Viewer }) {
  const { text } = await getText();
  const nothing = (
    <EmptyPanel Icon={MousePointerClickIcon} title={text.staff.today.choose} />
  );
  if (!id) return nothing;
  return (
    <Suspense key={id} fallback={<Skeleton className="h-96 rounded-xl" />}>
      <OpenCase id={id} viewer={viewer} otherwise={nothing} />
    </Suspense>
  );
}

async function OpenCase({
  id,
  viewer,
  otherwise,
}: {
  id: string;
  viewer: Viewer;
  otherwise: React.ReactNode;
}) {
  const item = await getCase(id);
  if (!item) return otherwise;
  const [{ text }, { tasks, allRequiredComplete }] = await Promise.all([
    getText(),
    getCaseTasks(id),
  ]);
  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <CaseHeader item={item} forStaff />
        <TextLink href={`/work/cases/${id}`}>{text.staff.today.fullPage}</TextLink>
      </div>
      <CaseDesk item={item} viewer={viewer} tasks={tasks} tasksDone={allRequiredComplete} />
      <StaffCase item={item} tasks={tasks} viewer={viewer} />
    </div>
  );
}
