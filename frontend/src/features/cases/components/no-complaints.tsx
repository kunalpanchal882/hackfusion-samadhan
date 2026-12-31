import { InboxIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { LinkButton } from "@/components/link-button";
import type { CaseFilter } from "../queries";
import { getText } from "@/lib/i18n/server";

export async function NoComplaints({ filter = "all", view = "table" }: { filter?: CaseFilter; view?: "table" | "cards" }) {
  const { text } = await getText();
  if (filter !== "all") {
    return (
      <EmptyPanel illustration="complaints" Icon={InboxIcon} title={text.cases.filteredEmpty}>
        <LinkButton href={{ pathname: "/complaints", query: { view } }} variant="outline">
          {text.home.seeAll}
        </LinkButton>
      </EmptyPanel>
    );
  }
  return (
    <EmptyPanel illustration="complaints" Icon={InboxIcon} title={text.cases.emptyTitle} text={text.cases.empty}>
      <LinkButton href="/report" className="mt-2">
        {text.report.title}
      </LinkButton>
    </EmptyPanel>
  );
}
