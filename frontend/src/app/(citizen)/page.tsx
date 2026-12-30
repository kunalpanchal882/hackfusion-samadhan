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
      aside={
        <div className="grid gap-8">
          {user && <OpenCases title={text.home.waiting} filter="resolved" />}
          {/* The side menu lists them on wide screens. */}
          {user && (
            <div className="lg:hidden">
              <OpenCases title={text.home.recent} filter="open" />
            </div>
          )}
          <HowItWorks />
        </div>
      }
    >
      <NewReport topics={<Topics />} />
    </PageFrame>
  );
}
