import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { TextLink } from "@/components/text-link";
import { getUser } from "@/features/auth/queries";
import { CaseDepartments } from "@/features/cases/components/case-departments";
import { CaseFacts } from "@/features/cases/components/case-facts";
import { CaseHeader } from "@/features/cases/components/case-header";
import { OpenQuestions } from "@/features/cases/components/open-questions";
import { ResolutionResponse } from "@/features/cases/components/resolution-response";
import { Timeline } from "@/features/cases/components/timeline";
import { getCase, getQuestions } from "@/features/cases/queries";
import { ChannelSettings } from "@/features/notifications/components/channel-settings";
import { listChannels } from "@/features/notifications/queries";
import { reviewAddress } from "@/features/report/report-address";
import { getConversation } from "@/features/report/queries";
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
    const { conversation } = await getConversation({ caseId: id });
    if (!conversation) notFound();
    redirect(reviewAddress(conversation.id));
  }
  const { resolution } = item;
  const justSent = sent === "1" && !resolution?.response && item.status !== "CLOSED" && item.status !== "CANCELLED";
  return (
    <PageFrame
      detail
      title={
        item.category ? policyText(item.category.subcategory, language) : text.cases.untitled
      }
      note={item.reference && `${text.cases.reference} ${item.reference}`}
      aside={<Timeline id={id} />}
      className="grid min-w-0 gap-4"
    >
      <CaseHeader item={item} justSent={justSent} />
      {item.status === "RESOLVED" && resolution && !resolution.response && (
        <ResolutionResponse
          id={id}
          resolution={{ id: resolution.id, description: resolution.description }}
          evidence={item.attachments.filter(({ fromStaff }) => fromStaff)}
        />
      )}
      {item.openQuestions.length > 0 && <OpenQuestions id={id} questions={item.openQuestions} />}
      <CaseFacts
        item={item}
        questions={await getQuestions(item)}
        canAddFiles={!["RESOLVED", "CLOSED", "CANCELLED"].includes(item.status)}
      />
      <CaseDepartments departments={item.departments} />
      {justSent && (
        <ChannelSettings
          saved={await listChannels()}
          title={text.cases.offerTitle}
          hint={text.cases.offerText}
        />
      )}
      {!justSent && (
        <TextLink href="/profile">{text.cases.changeChannels}</TextLink>
      )}
    </PageFrame>
  );
}
