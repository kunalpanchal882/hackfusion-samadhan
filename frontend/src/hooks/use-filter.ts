"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Changes one filter in the address, so the page shows the new selection at once. */
export function useFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  return (name: string, value: string, reset: string[] = []) => {
    const next = new URLSearchParams(current);
    if (value) next.set(name, value);
    else next.delete(name);
    // A page of the old selection means nothing in the new one.
    next.delete("cursor");
    for (const key of reset) next.delete(key);
    router.push(`${pathname}?${next}` as Route, { scroll: false });
  };
}
