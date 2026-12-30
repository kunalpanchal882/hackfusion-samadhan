import type { CaseDepartment } from "@hackfusion/shared";
import { CheckIcon, CircleDashedIcon, HourglassIcon, WrenchIcon } from "lucide-react";
import { Deadline } from "@/components/deadline";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const ICONS = {
  WAITING: HourglassIcon,
  NOT_STARTED: CircleDashedIcon,
  IN_PROGRESS: WrenchIcon,
  DONE: CheckIcon,
};

/** Every department that works on a case and how far it is. One alone is told elsewhere. */
export async function CaseDepartments({ departments }: { departments: CaseDepartment[] }) {
  const { text, language } = await getText();
  if (departments.length < 2) return null;
  return (
    <section>
      <h2 className="text-xl font-medium">{text.cases.departments}</h2>
      <ul className="mt-3 divide-y rounded-2xl bg-card px-5 shadow-soft">
        {departments.map(({ id, name, lead, progress, dueAt }) => {
          const Icon = ICONS[progress];
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1 basis-48">
                <h3 className="font-semibold">{policyText(name, language)}</h3>
                {lead && <p className="text-sm text-muted-foreground">{text.cases.lead}</p>}
              </div>
              <div className="text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Icon
                    className={cn("size-4", progress === "DONE" ? "text-success" : "text-brand")}
                    aria-hidden="true"
                  />
                  {text.cases.departmentProgress[progress]}
                </p>
                {progress !== "DONE" && (
                  <Deadline dueAt={dueAt} overdue={false} className="text-muted-foreground" />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
