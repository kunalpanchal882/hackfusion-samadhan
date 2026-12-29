import { InboxIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";

export async function NoComplaints() {
  const { text } = await getText();
  return (
    <EmptyPanel Icon={InboxIcon} title={text.cases.emptyTitle} text={text.cases.empty}>
      <LinkButton href="/report" className="mt-2">
        {text.report.title}
      </LinkButton>
    </EmptyPanel>
  );
}
