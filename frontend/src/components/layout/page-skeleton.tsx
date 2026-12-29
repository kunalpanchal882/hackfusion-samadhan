import { Skeleton } from "@/components/ui/skeleton";
import { PageFrame } from "./page-frame";

/** A title and a list, the shape most pages load into. */
export function PageSkeleton() {
  return (
    <PageFrame title={<Skeleton className="h-9 w-56" />} className="grid gap-4">
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
    </PageFrame>
  );
}
