import type { Route } from "next";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";

export async function MoreCases({
  base,
  query,
  nextCursor,
}: {
  base: Route;
  query: Record<string, string>;
  nextCursor: string | null;
}) {
  const { text } = await getText();
  if (!nextCursor) return null;
  return (
    <LinkButton
      href={{ pathname: base, query: { ...query, cursor: nextCursor } }}
      variant="outline"
      className="mt-6"
    >
      {text.common.more}
    </LinkButton>
  );
}
