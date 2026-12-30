import type { AiReview } from "@hackfusion/shared";
import { fill, LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getCategories } from "../queries";

/** The mood of the citizen and the numbers of the assistant, short enough to scan. */
export async function AiFacts({ review }: { review: AiReview }) {
  const [{ text, language }, categories] = await Promise.all([getText(), getCategories()]);
  const { ai, assessment } = text.staff;
  const { sentiment, confidence, breachProbability, suggestedCategoryId } = review;
  const percent = (share: number) =>
    new Intl.NumberFormat(LANGUAGES[language].locale, { style: "percent" }).format(share);
  const suggested = categories.find((item) => item.id === suggestedCategoryId);
  const facts = [
    sentiment && `${assessment.feeling}: ${assessment.feelings[sentiment] ?? sentiment}`,
    confidence !== null && fill(ai.sure, { percent: percent(confidence) }),
    breachProbability !== null && fill(ai.risk, { percent: percent(breachProbability) }),
    suggestedCategoryId &&
      `${ai.category}: ${suggested ? policyText(suggested.subcategory, language) : suggestedCategoryId}`,
  ].filter((fact) => typeof fact === "string" && fact !== "");
  return (
    <ul className="flex flex-wrap gap-2 text-sm">
      {facts.map((fact) => (
        <li key={fact as string} className="rounded-full bg-card px-3 py-1.5">
          {fact}
        </li>
      ))}
    </ul>
  );
}
