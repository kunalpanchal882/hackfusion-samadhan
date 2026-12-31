import type { CaseDetail, IntakeQuestion } from "@hackfusion/shared";
import { FileTextIcon, ImageIcon } from "lucide-react";
import { AttachmentList } from "@/components/attachment-list";
import { CaseSource } from "@/components/case-source";
import { UploadPhoto } from "@/components/upload-photo";
import { COMPLAINT_FILE_TYPES } from "@/lib/api/limits";
import { formatDate, joinNames, LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { involvedDepartments } from "@/lib/involved";

/** What the citizen sent. */
export async function CaseFacts({
  item,
  questions,
  forStaff = false,
  canAddFiles = false,
}: {
  item: CaseDetail;
  questions: IntakeQuestion[];
  forStaff?: boolean;
  canAddFiles?: boolean;
}) {
  const { text, language } = await getText();
  const { locale } = LANGUAGES[language];
  const answered = questions.filter(({ fieldId }) => fieldId in item.answers);
  const departments = involvedDepartments(item).map(({ name }) => policyText(name, language));
  const facts = [
    [text.cases.department, joinNames(departments, language)],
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
    <section className="@container/facts grid min-w-0 gap-4 rounded-2xl bg-card p-4 shadow-soft md:p-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FileTextIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {forStaff ? text.staff.case.reported : text.cases.description}
        </h2>
        {(item.description || item.identityProtected) && (
          <p className="mt-2 max-w-[65ch] leading-relaxed wrap-anywhere whitespace-pre-wrap">
            {item.description ?? text.staff.case.hidden}
          </p>
        )}
        {item.submittedAt && (
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {text.cases.sentOn.replace("{date}", formatDate(item.submittedAt, language))}
            <CaseSource source={item.source} />
          </p>
        )}
      </div>
      {facts.length > 0 && <dl className="grid gap-x-5 gap-y-2.5 border-t pt-3 @sm/facts:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-words">{value}</dd>
          </div>
        ))}
      </dl>}
      {(item.attachments.length > 0 || canAddFiles) && (
        <div className="grid gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ImageIcon className="size-5 text-primary" aria-hidden="true" />
            {text.cases.photos}
          </h2>
          <AttachmentList attachments={item.attachments} forStaff={forStaff} />
          {canAddFiles && (
            <UploadPhoto
              caseId={item.id}
              purpose="EVIDENCE"
              label={text.cases.addPhoto}
              accept={COMPLAINT_FILE_TYPES}
              multiple
            />
          )}
        </div>
      )}
    </section>
  );
}
