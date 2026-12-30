import { cn } from "@/lib/utils";
import { circleSize } from "../map-areas";

/** The number of problems, with the overdue ones in a red corner. */
export function ProblemCircle({
  problems,
  overdue,
  most,
  approximate = false,
}: {
  problems: number;
  overdue: number;
  most: number;
  /** A dashed edge: we know the taluka, not the village. */
  approximate?: boolean;
}) {
  const size = `${circleSize(problems, most)}rem`;
  return (
    <span
      className={cn(
        "relative grid place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums shadow-raised ring-2 ring-card transition-transform duration-200 group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-ring motion-reduce:transition-none",
        approximate &&
          "border-2 border-dashed border-primary bg-card text-primary ring-0",
      )}
      style={{ width: size, height: size }}
    >
      {problems}
      {overdue > 0 && (
        <span className="absolute -top-2.5 -right-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-xs font-semibold text-card ring-2 ring-card">
          {overdue}
        </span>
      )}
    </span>
  );
}
