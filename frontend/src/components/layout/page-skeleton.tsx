import { Skeleton } from "@/components/ui/skeleton";
import { PageFrame } from "./page-frame";

/** A title and a list, the shape most pages load into. */
export function PageSkeleton({ narrow }: { narrow?: boolean }) {
  return (
    <PageFrame narrow={narrow}>
      <Skeleton className="h-9 w-56" />
      <div className="mt-8 grid gap-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    </PageFrame>
  );
}
