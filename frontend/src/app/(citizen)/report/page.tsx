import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { listChannels } from "@/features/notifications/queries";
import { ReportWorkspace } from "@/features/report/components/report-workspace";
import { getCurrentConversation, getFormLists } from "@/features/report/queries";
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
  const [{ topic }, { text }, user, current, lists] = await Promise.all([
    searchParams,
    getText(),
    getVisitor(),
    getCurrentConversation(),
    getFormLists(),
  ]);
  const channels = user ? await listChannels() : [];
  const topics: Record<string, { starter: string } | undefined> = text.topics;
  const starter = (typeof topic === "string" && topics[topic]?.starter) || "";
  return (
      <ReportWorkspace
        current={current}
        lists={lists}
        signedIn={user !== null}
        whatsapp={channels.some((c) => c.channel === "WHATSAPP" && c.available)}
        starter={starter}
      />
  );
}
