import { ShieldAlertIcon, SparklesIcon } from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { getAiReview } from "../queries";
import { AiFacts } from "./ai-facts";
import { SimilarCases } from "./similar-cases";
import { SuggestedTasks } from "./suggested-tasks";

/** What the assistant found. It is always marked as advice, and nothing happens by itself. */
export async function AiSuggestions({
  caseId,
  primaryTaskId,
  canSplit,
}: {
  caseId: string;
  /** A suggested task may have to wait for the main one. */
  primaryTaskId: string | undefined;
  canSplit: boolean;
}) {
  const [{ text }, review] = await Promise.all([getText(), getAiReview(caseId)]);
  const { ai, assessment } = text.staff;
  const running = review?.status === "QUEUED" || review?.status === "RUNNING";
  return (
    <section className="rounded-2xl bg-muted p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-xl font-medium">
          <SparklesIcon className="size-5" aria-hidden="true" />
          {ai.title}
        </h2>
        <p className="text-sm text-muted-foreground">{ai.advice}</p>
      </div>
      {!review?.summary && (
        <p className="mt-3" role="status">
          {running ? ai.waiting : ai.unavailable}
        </p>
      )}
      {review?.instructionsIgnored && (
        <p className="mt-4 flex gap-3 rounded-lg bg-card p-4 text-sm">
          <ShieldAlertIcon className="size-5 shrink-0 text-destructive" aria-hidden="true" />
          {ai.instructions}
        </p>
      )}
      {review?.policyReason && (
        <p className="mt-4 rounded-lg bg-card p-4 text-sm">
          <span className="font-medium">
            {review.automaticAnswer ? assessment.answered : assessment.decision}:
          </span>{" "}
          {assessment.rules[review.policyReason] ?? review.policyReason}
        </p>
      )}
      {review?.summary && (
        <div className="mt-4 grid gap-5">
          <p className="break-words">{review.summary}</p>
          <AiFacts review={review} />
          {review.suggestedTasks.length > 0 && (
            <SuggestedTasks
              caseId={caseId}
              primaryTaskId={primaryTaskId}
              tasks={review.suggestedTasks}
              canAdd={canSplit}
            />
          )}
          {review.similarCases.length > 0 && <SimilarCases cases={review.similarCases} />}
        </div>
      )}
    </section>
  );
}
