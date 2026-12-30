import type { StaffRole, User } from "@hackfusion/shared";
import type { Option } from "@/components/forms/choice";
import { getText } from "@/lib/i18n/server";
import { PersonActions } from "./person-actions";

export async function PersonRow({
  person: { id, name, email, departmentId, disabled, role },
  department,
  departments,
  isSelf,
}: {
  person: User & { role: StaffRole };
  /** Its name in the reader's language. */
  department: string;
  departments: Option[];
  isSelf: boolean;
}) {
  const { admin } = (await getText()).text.staff;
  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <span
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
        aria-hidden="true"
      >
        {(name ?? email ?? "•").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="font-semibold">
          {name ?? email}
          {disabled && (
            <span className="ml-2 rounded-full bg-secondary px-2.5 py-1 text-xs">
              {admin.disabled}
            </span>
          )}
        </h2>
        <p className="text-sm break-words text-muted-foreground">
          {email} · {department}
        </p>
      </div>
      <PersonActions
        person={{ id, name, departmentId, disabled, role }}
        departments={departments}
        isSelf={isSelf}
      />
    </li>
  );
}
