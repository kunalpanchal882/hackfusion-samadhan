import { MessageSquareTextIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { getVisitor } from "@/features/auth/queries";
import { listChannels } from "@/features/notifications/queries";
import { ReportWorkspace } from "@/features/report/components/report-workspace";
import { UnsentDraft } from "@/features/report/components/unsent-draft";
import { getConversation, getFormLists } from "@/features/report/queries";
import { reportAddress } from "@/features/report/report-address";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Report a problem" };

export default function ReportPage(props: PageProps<"/report">) {
  return (
    <Suspense fallback={<PageSkeleton split report />}>
      <Workspace {...props} />
    </Suspense>
  );
}

async function Workspace({ searchParams }: PageProps<"/report">) {
  const query = await searchParams;
  const chat = typeof query.chat === "string" ? query.chat : null;
  const topic = typeof query.topic === "string" ? query.topic : null;
  const [{ text }, user, current, lists] = await Promise.all([
    getText(),
    getVisitor(),
    getConversation(chat ? { id: chat } : {}),
    getFormLists(),
  ]);
  const elsewhere = reportAddress(chat, topic, current);
  if (elsewhere || !chat) redirect(elsewhere ?? "/report");
  if (!user && !current.conversation) {
    const { conversation, draft } = await getConversation();
    if (conversation && draft) {
      const { id, description } = draft;
      return (
        <PageFrame Icon={MessageSquareTextIcon} title={text.report.title} narrow>
          <UnsentDraft draft={{ id, description }} chat={conversation.id} newChat={chat} />
        </PageFrame>
      );
    }
  }
  const channels = user ? await listChannels() : [];
  const topics: Record<string, { starter: string } | undefined> = text.topics;
  const starter = (topic && topics[topic]?.starter) || "";
  return (
    <ReportWorkspace
      // Another chat starts clean. Next.js would otherwise keep the last one on screen.
      key={chat}
      chat={chat}
      review={query.review === "1" && Boolean(current.draft)}
      manual={query.form === "1" && !current.draft && !current.conversation}
      current={current}
      lists={lists}
      signedIn={user !== null}
      whatsapp={channels.some((c) => c.channel === "WHATSAPP" && c.available)}
      starter={starter}
    />
  );
}
