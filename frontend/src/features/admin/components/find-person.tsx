"use client";

import { SearchIcon } from "lucide-react";
import { useState } from "react";
import { useFilter } from "@/hooks/use-filter";
import { useText } from "@/lib/i18n/text-provider";

/** Keeps the other filters, unlike a plain form. */
export function FindPerson({ search = "" }: { search?: string }) {
  const { find } = useText().text.staff.admin;
  const setFilter = useFilter();
  const [value, setValue] = useState(search);
  return (
    <form
      role="search"
      className="flex h-14 items-center gap-2 rounded-lg border border-input bg-card px-3 has-focus-visible:ring-2 has-focus-visible:ring-ring"
      onSubmit={(event) => {
        event.preventDefault();
        setFilter("search", value.trim());
      }}
    >
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        type="search"
        maxLength={80}
        aria-label={find}
        placeholder={find}
        value={value}
        onChange={({ target }) => {
          setValue(target.value);
          // The cross in the field also shows everyone again.
          if (!target.value) setFilter("search", "");
        }}
        className="min-h-11 w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
      />
    </form>
  );
}
