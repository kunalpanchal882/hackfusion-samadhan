import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { OpenCases } from "@/features/cases/components/open-cases";
import { HowItWorks } from "@/features/home/components/how-it-works";
import { Topics } from "@/features/home/components/topics";
import { ProblemBox } from "@/features/report/components/problem-box";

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
    <PageFrame className="grid grid-cols-1 gap-8 md:gap-10 md:py-8">
      {/* Someone who already reported something comes back to see how it is going. */}
      {user && <OpenCases />}
      <ProblemBox />
      <Topics />
      <HowItWorks />
    </PageFrame>
  );
}
