import { ShieldAlertIcon, SparklesIcon } from "lucide-react";
import { fill, LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getAiReview, getCategories } from "../queries";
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
  const [{ text, language }, review, categories] = await Promise.all([
    getText(),
    getAiReview(caseId),
    getCategories(),
  ]);
  const { ai } = text.staff;
  const running = review?.status === "QUEUED" || review?.status === "RUNNING";
  const nameOf = (id: string) => {
    const category = categories.find((item) => item.id === id);
    return category ? policyText(category.subcategory, language) : id;
  };
  const percent = (share: number) =>
    new Intl.NumberFormat(LANGUAGES[language].locale, { style: "percent" }).format(share);

  return (
    <section className="rounded-xl bg-muted p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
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
        <p className="mt-4 flex gap-3 rounded-lg bg-background p-4 text-sm">
          <ShieldAlertIcon className="size-5 shrink-0 text-destructive" aria-hidden="true" />
          {ai.instructions}
        </p>
      )}
      {review?.summary && (
        <div className="mt-4 grid gap-5">
          <p className="break-words">{review.summary}</p>
          <ul className="flex flex-wrap gap-2 text-sm">
            {review.confidence !== null && (
              <li className="rounded-full bg-background px-3 py-1.5">
                {fill(ai.sure, { percent: percent(review.confidence) })}
              </li>
            )}
            {review.breachProbability !== null && (
              <li className="rounded-full bg-background px-3 py-1.5">
                {fill(ai.risk, { percent: percent(review.breachProbability) })}
              </li>
            )}
            {review.suggestedCategoryId && (
              <li className="rounded-full bg-background px-3 py-1.5">
                {ai.category}: {nameOf(review.suggestedCategoryId)}
              </li>
            )}
          </ul>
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
