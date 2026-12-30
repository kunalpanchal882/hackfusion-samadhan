import type { CategorySettings } from "@hackfusion/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getCategorySettings, getDepartments } from "../queries";
import { ChangeThreshold } from "./change-threshold";

export async function CategoryTable() {
  const [{ text, language }, categories, departments] = await Promise.all([
    getText(),
    getCategorySettings(),
    getDepartments(),
  ]);
  const { admin } = text.staff;
  const departmentOf = (id: string) =>
    policyText(departments.find((item) => item.id === id)?.name ?? id, language);

  const row = (item: CategorySettings) => {
    const name = policyText(item.subcategory, language);
    return (
      <TableRow key={item.id}>
        <TableCell className="py-3 pl-0 whitespace-normal sm:min-w-52">
          <span className="font-medium">{name}</span>
          <span className="block text-sm text-muted-foreground">
            {departmentOf(item.departmentId)}
          </span>
          <span className="block text-sm sm:hidden">
            {admin.deadline}: {fill(admin.days, { days: String(item.slaDays) })}
          </span>
        </TableCell>
        <TableCell className="tabular-nums max-sm:hidden">
          {fill(admin.days, { days: String(item.slaDays) })}
        </TableCell>
        <TableCell className="pr-0 whitespace-normal">
          {item.autoResolutionAllowed ? (
            <ChangeThreshold id={item.id} name={name} threshold={item.confidenceThreshold} />
          ) : (
            admin.always
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <section className="grid grid-cols-1 gap-4">
      <div>
        <h2 className="text-xl font-medium">{admin.categories}</h2>
        <p className="mt-1 text-muted-foreground">{admin.categoriesText}</p>
      </div>
      <Table className="text-base">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-0">{admin.name}</TableHead>
            <TableHead className="max-sm:hidden">{admin.deadline}</TableHead>
            <TableHead className="pr-0">{admin.threshold}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{categories.filter(({ active }) => active).map(row)}</TableBody>
      </Table>
    </section>
  );
}
