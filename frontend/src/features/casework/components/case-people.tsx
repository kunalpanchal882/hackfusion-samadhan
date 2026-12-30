import type { CaseDetail } from "@hackfusion/shared";
import { PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CaseSource } from "@/components/case-source";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { formatPhone } from "@/lib/phone";

/** Who has the case, who sent it and how, with a number to call. */
export async function CasePeople({ item }: { item: CaseDetail }) {
  const { text, language } = await getText();
  const { case: words, assessment } = text.staff;
  const { citizen, officer, escalationOwner } = item.staff ?? {};
  const department = item.department && policyText(item.department.name, language);
  const people: [string, ReactNode][] = [
    // Several departments have their own list.
    [text.cases.department, item.departments.length < 2 && department],
    [words.priority, item.priority && words.priorities[item.priority]],
    [words.officer, officer?.name ?? words.noOfficer],
    [words.escalatedTo, escalationOwner?.name],
    [words.source, <CaseSource key="source" source={item.source} />],
    [words.citizen, item.identityProtected ? words.hidden : (citizen?.name ?? (citizen && assessment.noName))],
  ];
  return (
    <div className="grid gap-4 border-t pt-5">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {people
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
      </dl>
      {item.staff && !item.staff.phoneVerified && (
        <p className="w-fit rounded-full bg-muted px-3 py-1.5 text-sm">{assessment.unverified}</p>
      )}
      {!item.identityProtected && citizen?.phone && (
        <a
          href={`tel:${citizen.phone}`}
          className="-my-2 flex min-h-11 w-fit items-center gap-2 font-medium text-primary underline underline-offset-4"
        >
          <PhoneIcon className="size-4" aria-hidden="true" />
          {formatPhone(citizen.phone)}
        </a>
      )}
    </div>
  );
}
