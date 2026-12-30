import type { PolicyLog } from "@hackfusion/shared";
import { formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { ProblemList } from "./problem-list";

/** Every attempt, with the lines to fix when one was rejected. */
export async function PolicyHistory({ imports }: { imports: PolicyLog["imports"] }) {
  const { text, language } = await getText();
  const { admin } = text.staff;
  return (
    <section>
      <h2 className="text-xl font-medium">{admin.history}</h2>
      <ol className="mt-2 divide-y">
        {imports.map(({ id, versionId, status, errors, createdAt, importedBy }) => (
          <li key={id} className="py-4">
            <p className="font-medium">
              {versionId} · {admin.importStatuses[status]}
            </p>
            <p className="text-sm text-muted-foreground">
              {[importedBy?.name ?? admin.system, formatDate(createdAt, language, true)].join(
                " · ",
              )}
            </p>
            {errors.length > 0 && (
              <details className="mt-2 rounded-lg bg-danger-tint px-4 text-sm">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium">
                  {admin.problems} {errors.length}
                </summary>
                <div className="pb-4">
                  <ProblemList problems={errors} line={admin.line} />
                </div>
              </details>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
