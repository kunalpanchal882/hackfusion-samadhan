import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { RecentCases } from "@/features/cases/components/recent-cases";
import { Hero } from "@/features/home/components/hero";
import { HowItWorks } from "@/features/home/components/how-it-works";
import { getTalukas } from "@/features/home/queries";
import { Topics } from "@/features/home/components/topics";

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  await getVisitor();
  return (
      <PageFrame className="grid grid-cols-1 gap-14 md:gap-16">
        <Hero talukas={await getTalukas()} />
        <Suspense>
          <Recent />
        </Suspense>
        <Topics />
        <HowItWorks />
      </PageFrame>
  );
}

async function Recent() {
  const user = await getVisitor();
  return user && <RecentCases />;
}
