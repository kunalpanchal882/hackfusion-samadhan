import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { listVotes } from "../queries";
import { CastVote } from "./cast-vote";

/** Votes that wait for this supervisor. They see the kind of case, never the person. */
export async function VotesToCast() {
  const [{ text, language }, votes] = await Promise.all([getText(), listVotes()]);
  if (votes.length === 0) return null;
  const { reveal } = text.staff;
  return (
    <section>
      <h2 className="text-xl font-medium">
        {reveal.votes} <span className="text-muted-foreground">{votes.length}</span>
      </h2>
      <p className="mt-1 text-muted-foreground">{reveal.votesText}</p>
      <ul className="mt-2 divide-y rounded-2xl bg-card shadow-soft">
        {votes.map((vote) => (
          <li key={vote.id} className="grid gap-2 p-5">
            <p className="font-semibold">
              {vote.category ? policyText(vote.category, language) : text.cases.untitled}
            </p>
            <p className="text-sm text-muted-foreground">
              {[vote.taluka && policyText(vote.taluka, language), vote.reference]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="break-words">{vote.reason}</p>
            <p className="text-sm font-medium">
              {fill(reveal.openUntil, { date: formatDate(vote.endsAt, language) })}
            </p>
            <CastVote voteId={vote.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
