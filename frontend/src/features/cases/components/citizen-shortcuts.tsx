import { FilePenLineIcon } from "lucide-react";
import Link from "next/link";
import { getText } from "@/lib/i18n/server";
import { listCases } from "../queries";

/** Back to a complaint that was not sent yet. */
export async function CitizenShortcuts() {
  const [{ text }, drafts] = await Promise.all([
    getText(),
    listCases({ filter: "drafts", limit: 1 }),
  ]);
  if (drafts.items.length === 0) return null;
  return (
    <Link
      href="/complaints?filter=drafts"
      className="inline-flex min-h-11 items-center gap-2 justify-self-center rounded-full bg-card px-4 py-2 text-sm font-medium text-link shadow-soft hover:bg-brand-tint"
    >
      <FilePenLineIcon className="size-4" aria-hidden="true" />
      {text.home.resume}
    </Link>
  );
}
