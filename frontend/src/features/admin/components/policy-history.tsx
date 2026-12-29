import type { PolicyLog, PolicyProblem } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

const MAX_PROBLEMS = 20;

/** Every attempt, with the lines to fix when one was rejected. */
export async function PolicyHistory({ imports }: { imports: PolicyLog["imports"] }) {
  const { text, language } = await getText();
  const { admin } = text.staff;
  const place = ({ file, row, column }: PolicyProblem) =>
    [file, row && fill(admin.line, { row: String(row) }), column].filter(Boolean).join(", ");
  return (
    <section>
      <h2 className="text-xl font-semibold">{admin.history}</h2>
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
                <ul className="grid gap-2 pb-4">
                  {errors.slice(0, MAX_PROBLEMS).map((problem, index) => (
                    <li key={index} className="break-words">
                      <span className="block text-muted-foreground">{place(problem)}</span>
                      {problem.message}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
