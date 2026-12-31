"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useText } from "@/lib/i18n/text-provider";
import { PageFrame } from "./page-frame";

/** A title and a list, the shape most pages load into. */
export function PageSkeleton({ split = false, report = false }: { split?: boolean; report?: boolean }) {
  const { text } = useText();
  return (
    <PageFrame title={<Skeleton className="h-9 w-56" />} className="grid gap-4">
      <span role="status" className="sr-only">
        {text.app.loading}
      </span>
      <div className={split ? "@container grid gap-4 xl:grid-cols-[2fr_3fr]" : "grid gap-4"}>
        {report ? (
          <div className="grid gap-6">
            <Skeleton className="h-12 w-2/3 rounded-xl" />
            <Skeleton className="mt-36 h-28 rounded-2xl" />
          </div>
        ) : (
          <div className="grid gap-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        )}
        {split && <Skeleton className="hidden rounded-2xl xl:block" />}
      </div>
    </PageFrame>
  );
}
