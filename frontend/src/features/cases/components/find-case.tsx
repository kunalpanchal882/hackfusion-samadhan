import { SearchIcon } from "lucide-react";
import Form from "next/form";
import { getText } from "@/lib/i18n/server";

/** Finds cases by number, place, category or words of the complaint. */
export async function FindCase({ search }: { search?: string }) {
  const { text } = await getText();
  return (
    <Form
      action="/work/cases"
      className="flex min-h-11 items-center gap-2 rounded-full bg-card px-3.5 shadow-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
    >
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        type="search"
        name="search"
        required
        maxLength={80}
        key={search}
        defaultValue={search}
        aria-label={text.staff.nav.find}
        placeholder={text.staff.nav.search}
        className="min-h-11 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </Form>
  );
}
