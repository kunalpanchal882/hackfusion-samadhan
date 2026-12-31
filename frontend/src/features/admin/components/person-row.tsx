import type { StaffRole, User } from "@hackfusion/shared";
import { TableCell, TableRow } from "@/components/ui/table";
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
    <TableRow>
      <TableCell>
        <div className="flex items-start gap-3">
          <span
            className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-brand-tint font-semibold text-primary sm:flex"
            aria-hidden="true"
          >
            {(name ?? email ?? "•").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold">
              {name ?? email}
              {disabled && (
                <span className="ml-2 rounded-full bg-secondary px-2.5 py-1 text-xs">
                  {admin.disabled}
                </span>
              )}
            </h2>
            <p className="text-sm break-words text-muted-foreground">
              {email}
              <span className="block sm:hidden">{department}</span>
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden sm:table-cell">{department}</TableCell>
      <TableCell>
        <PersonActions
          person={{ id, name, departmentId, disabled, role }}
          departments={departments}
          isSelf={isSelf}
        />
      </TableCell>
    </TableRow>
  );
}
