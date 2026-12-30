import type { CaseDetail, UserRole } from "@hackfusion/shared";
import { EyeOffIcon } from "lucide-react";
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
    <section className="grid gap-4 rounded-2xl bg-card p-5 shadow-soft md:p-6">
      <div className="flex gap-3">
        <EyeOffIcon className="mt-1 size-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-xl font-medium">{reveal.title}</h2>
          <p className="mt-1 text-muted-foreground">{reveal.text}</p>
        </div>
      </div>
      {latest && (
        <div className="rounded-xl bg-muted p-4">
          <p className="font-medium">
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
          <p className="mt-2 text-sm break-words text-muted-foreground">{latest.reason}</p>
        </div>
      )}
      {canSeeName && <ShowName caseId={item.id} />}
      {canRequest && <AskForVote caseId={item.id} />}
    </section>
  );
}
