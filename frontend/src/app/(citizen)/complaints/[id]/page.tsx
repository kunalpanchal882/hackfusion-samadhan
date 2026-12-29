import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getUser } from "@/features/auth/queries";
import { CaseFacts } from "@/features/cases/components/case-facts";
import { CaseHeader } from "@/features/cases/components/case-header";
import { OpenQuestions } from "@/features/cases/components/open-questions";
import { ResolutionResponse } from "@/features/cases/components/resolution-response";
import { Timeline } from "@/features/cases/components/timeline";
import { getCase, getQuestions } from "@/features/cases/queries";
import { SavedDraft } from "@/features/report/components/saved-draft";
import { getFormLists } from "@/features/report/queries";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Complaint" };

export default function ComplaintPage(props: PageProps<"/complaints/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Complaint {...props} />
    </Suspense>
  );
}

async function Complaint({ params, searchParams }: PageProps<"/complaints/[id]">) {
  const [{ id }, { sent }, user, { text, language }] = await Promise.all([
    params,
    searchParams,
    getUser(),
    getText(),
  ]);
  // Links in messages lead here for everyone.
  if (user && user.role !== "CITIZEN") redirect(`/work/cases/${id}`);
  const item = await getCase(id);
  if (!item) notFound();
  if (item.status === "DRAFT") {
    return (
      <PageFrame title={text.cases.untitled} narrow>
        <SavedDraft saved={item} lists={await getFormLists()} signedIn={user !== null} />
      </PageFrame>
    );
  }
  const { resolution } = item;
  return (
    <PageFrame
      title={
        item.category ? policyText(item.category.subcategory, language) : text.cases.untitled
      }
      note={item.reference && `${text.cases.reference} ${item.reference}`}
      aside={<Timeline id={id} />}
      className="grid gap-8"
    >
        <CaseHeader item={item} justSent={sent === "1"} />
        {item.status === "RESOLVED" && resolution && !resolution.response && (
          <ResolutionResponse id={id} resolution={resolution} />
        )}
        {item.openQuestions.length > 0 && (
          <OpenQuestions id={id} questions={item.openQuestions} />
        )}
        <CaseFacts item={item} questions={await getQuestions(item)} />
    </PageFrame>
  );
}
