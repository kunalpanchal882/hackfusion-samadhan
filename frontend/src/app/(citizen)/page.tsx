import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { CitizenShortcuts } from "@/features/cases/components/citizen-shortcuts";
import { Topics } from "@/features/home/components/topics";
import { NewReport } from "@/features/report/components/new-report";

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const user = await getVisitor();
  return (
    <PageFrame centered className="mx-auto grid w-full max-w-2xl gap-6 px-1 py-6">
      <NewReport />
      {user && <CitizenShortcuts />}
      <Topics />
    </PageFrame>
  );
}
