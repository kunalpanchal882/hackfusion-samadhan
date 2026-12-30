import type { CaseDetail, IntakeQuestion } from "@hackfusion/shared";
import { AttachmentList } from "@/components/attachment-list";
import { CaseSource } from "@/components/case-source";
import { formatDate, LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

/** What the citizen sent. */
export async function CaseFacts({
  item,
  questions,
  forStaff = false,
}: {
  item: CaseDetail;
  questions: IntakeQuestion[];
  forStaff?: boolean;
}) {
  const { text, language } = await getText();
  const { locale } = LANGUAGES[language];
  const place = [item.locality, item.taluka && policyText(item.taluka, language)];
  const answered = questions.filter(({ fieldId }) => fieldId in item.answers);
  const facts = [
    [text.cases.department, item.department && policyText(item.department.name, language)],
    [text.cases.location, place.filter(Boolean).join(", ")],
    [text.draft.people, item.affectedPopulation?.toLocaleString(locale)],
    ...answered.map(({ fieldId, prompt }) => {
      const answer = item.answers[fieldId];
      if (typeof answer === "boolean") {
        return [policyText(prompt, language), text.common[answer ? "yes" : "no"]];
      }
      return [policyText(prompt, language), policyText(String(answer), language)];
    }),
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <section className="grid gap-6">
      <div>
        <h2 className="text-xl font-medium">
          {forStaff ? text.staff.case.reported : text.cases.description}
        </h2>
        <p className="mt-3 break-words whitespace-pre-wrap">
          {item.description ?? (item.identityProtected && text.staff.case.hidden)}
        </p>
        {item.submittedAt && (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {text.cases.sentOn.replace("{date}", formatDate(item.submittedAt, language))}
            <CaseSource source={item.source} />
          </p>
        )}
      </div>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {item.attachments.length > 0 && (
        <div className="grid gap-3">
          <h2 className="text-xl font-medium">{text.cases.photos}</h2>
          <AttachmentList attachments={item.attachments} forStaff={forStaff} />
        </div>
      )}
    </section>
  );
}
