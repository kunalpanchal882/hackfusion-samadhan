import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { ReportWorkspace } from "@/features/report/components/report-workspace";
import { getCurrentConversation, getFormLists } from "@/features/report/queries";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Report a problem" };

export default function ReportPage(props: PageProps<"/report">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Workspace {...props} />
    </Suspense>
  );
}

async function Workspace({ searchParams }: PageProps<"/report">) {
  const [query, { text, language }, user, current, lists] = await Promise.all([
    searchParams,
    getText(),
    getVisitor(),
    getCurrentConversation(),
    getFormLists(),
  ]);
  const { topic, about, taluka } = query;
  const topics: Record<string, { starter: string } | undefined> = text.topics;
  const starter = [
    typeof about === "string" && about.trim(),
    typeof topic === "string" && topics[topic]?.starter,
    lists.talukas.includes(String(taluka)) && policyText(String(taluka), language),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <>
      <h1 className="sr-only">{text.report.title}</h1>
      <ReportWorkspace
        current={current}
        lists={lists}
        signedIn={user !== null}
        starter={starter}
      />
    </>
  );
}
