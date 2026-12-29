import { SearchIcon } from "lucide-react";
import Form from "next/form";
import { getText } from "@/lib/i18n/server";

/** Finds a case by the number a caller reads out. */
export async function FindCase() {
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
        maxLength={40}
        aria-label={text.staff.nav.find}
        placeholder={text.staff.nav.find}
        className="min-h-11 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </Form>
  );
}
