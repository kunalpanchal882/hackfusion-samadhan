import type { CaseDetail, UserRole } from "@hackfusion/shared";
import { ClockIcon } from "lucide-react";
import { CivicIllustration } from "@/components/illustrations/civic-illustration";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { getReveal } from "../queries";
import { AskForVote } from "./ask-for-vote";
import { ShowName } from "./show-name";

/** Why the name is hidden, and the vote that can show it to a senior officer. */
export async function HiddenName({ item, role }: { item: CaseDetail; role: UserRole }) {
  // An admin only follows cases and has no part in the vote.
  if (!item.identityProtected || role === "ADMIN") return null;
  const [{ text, language }, { latest, canRequest, canSeeName }] = await Promise.all([
    getText(),
    getReveal(item.id),
  ]);
  const { reveal } = text.staff;
  return (
    <section className="grid gap-3 rounded-2xl border border-primary/10 bg-card p-4 shadow-soft md:p-5">
      <div className="flex gap-3">
        <CivicIllustration kind="privacy" className="size-12" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{reveal.privacy}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{reveal.text}</p>
        </div>
      </div>
      {latest && (
        <div className="rounded-xl bg-muted p-4">
          <p className="flex items-center gap-2 font-semibold">
            {latest.status === "OPEN" && <ClockIcon className="size-4 text-primary" aria-hidden="true" />}
            {latest.status === "OPEN"
              ? fill(reveal.openUntil, { date: formatDate(latest.endsAt, language) })
              : reveal.results[latest.status]}
          </p>
          <p className="text-sm">
            {fill(reveal.counts, {
              yes: String(latest.approvals),
              no: String(latest.rejections),
            })}
          </p>
          <p className="mt-2 text-xs font-semibold text-muted-foreground">{reveal.requestReason}</p>
          <p className="text-sm wrap-anywhere">{latest.reason}</p>
        </div>
      )}
      {canSeeName && <ShowName caseId={item.id} />}
      {canRequest && <AskForVote caseId={item.id} />}
    </section>
  );
}
