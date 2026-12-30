import { ChartNoAxesColumnIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";

/** For officers who open the address of the reports. */
export async function NoReports() {
  const { reports } = (await getText()).text.staff;
  return (
    <EmptyPanel
      Icon={ChartNoAxesColumnIcon}
      title={reports.noAccess}
      text={reports.noAccessText}
    >
      <LinkButton href="/work">{reports.toWork}</LinkButton>
    </EmptyPanel>
  );
}
