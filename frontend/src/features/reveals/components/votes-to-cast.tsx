import { VoteIcon } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { TableCell, TableRow } from "@/components/ui/table";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { listVotes } from "../queries";
import { CastVote } from "./cast-vote";

export async function VotesToCast() {
  const [{ text, language }, votes] = await Promise.all([getText(), listVotes()]);
  if (!votes.length) return null;
  const { reveal } = text.staff;
  return (
    <section className="grid gap-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <VoteIcon className="size-5 text-primary" aria-hidden="true" />
        {reveal.privacy} <span className="text-sm text-muted-foreground">{votes.length}</span>
      </h2>
      <p className="text-sm text-muted-foreground">{reveal.votesText}</p>
      <DataTable label={reveal.votes} columns={[
        { label: text.cases.title, className: "w-[52%]" },
        { label: text.staff.case.actions },
      ]}>
        {votes.map((vote) => {
          const title = vote.category ? policyText(vote.category, language) : text.cases.untitled;
          const context = [vote.reference, vote.taluka && policyText(vote.taluka, language)].filter(Boolean).join(" · ");
          const deadline = fill(reveal.openUntil, { date: formatDate(vote.endsAt, language, true) });
          return (
            <TableRow key={vote.id}>
              <TableCell>
                <p className="font-semibold">{title}</p>
                <p className="text-xs text-muted-foreground">{context}</p>
                <p className="mt-2 line-clamp-2 text-sm">{vote.reason}</p>
              </TableCell>
              <TableCell>
                <p className="mb-2 text-xs text-muted-foreground">{deadline}</p>
                <CastVote voteId={vote.id} reason={vote.reason} context={[title, context, deadline].filter(Boolean).join(" · ")} />
              </TableCell>
            </TableRow>
          );
        })}
      </DataTable>
    </section>
  );
}
