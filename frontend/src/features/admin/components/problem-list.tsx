import type { PolicyProblem } from "@hackfusion/shared";
import { fill } from "@/lib/i18n/language";

const MAX_PROBLEMS = 20;

/** Where each mistake is, and what is wrong with it. */
export function ProblemList({ problems, line }: { problems: PolicyProblem[]; line: string }) {
  const place = ({ file, row, column }: PolicyProblem) =>
    [file, row && fill(line, { row: String(row) }), column].filter(Boolean).join(", ");
  return (
    <ul className="grid gap-2">
      {problems.slice(0, MAX_PROBLEMS).map((problem, index) => (
        <li key={index} className="break-words">
          <span className="block text-muted-foreground">{place(problem)}</span>
          {problem.message}
        </li>
      ))}
    </ul>
  );
}
