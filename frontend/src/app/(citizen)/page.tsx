import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { OpenCases } from "@/features/cases/components/open-cases";
import { HowItWorks } from "@/features/home/components/how-it-works";
import { Topics } from "@/features/home/components/topics";
import { NewReport } from "@/features/report/components/new-report";
import { getText } from "@/lib/i18n/server";

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const [user, { text }] = await Promise.all([getVisitor(), getText()]);
  return (
    <PageFrame
      title={text.home.assistant}
      note={text.home.languages}
      glow
      className="flex min-h-full flex-col"
      // Someone who already reported something comes back to see how it is going.
      aside={user ? <OpenCases otherwise={<HowItWorks />} /> : <HowItWorks />}
    >
      <NewReport topics={<Topics />} />
    </PageFrame>
  );
}
