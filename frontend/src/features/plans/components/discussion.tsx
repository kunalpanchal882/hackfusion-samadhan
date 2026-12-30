import type { CaseMessage } from "@hackfusion/shared";
import { MoreDetails } from "@/components/more-details";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { WriteMessage } from "./write-message";

const SHOWN = 5;

/** What the departments and the senior officer write to each other. Newest last, as in a chat. */
export async function Discussion({
  caseId,
  messages,
  canWrite,
  open,
}: {
  caseId: string;
  messages: CaseMessage[];
  canWrite: boolean;
  open: boolean;
}) {
  const { text, language } = await getText();
  const { plan: words, roles } = text.staff;
  if (messages.length === 0 && !canWrite) return null;

  const row = ({ id, author, department, text: words, createdAt }: CaseMessage) => (
    <li key={id}>
      <p className="text-sm">
        <span className="font-medium">
          {department ? policyText(department, language) : roles[author.role]}
        </span>{" "}
        <span className="text-muted-foreground">
          {[author.name, formatDate(createdAt, language, true)].filter(Boolean).join(" · ")}
        </span>
      </p>
      <p className="mt-0.5 break-words whitespace-pre-line">{words}</p>
    </li>
  );
  const list = "grid gap-4";
  const earlier = messages.slice(0, -SHOWN);
  return (
    <MoreDetails
      open={open}
      label={
        messages.length > 0
          ? fill(words.discussion, { count: String(messages.length) })
          : words.start
      }
    >
      <div className="grid gap-4 pt-2">
        {earlier.length > 0 && (
          <MoreDetails label={fill(words.earlier, { count: String(earlier.length) })}>
            <ul className={list}>{earlier.map(row)}</ul>
          </MoreDetails>
        )}
        {messages.length > 0 && <ul className={list}>{messages.slice(-SHOWN).map(row)}</ul>}
        {canWrite && <WriteMessage caseId={caseId} />}
      </div>
    </MoreDetails>
  );
}
