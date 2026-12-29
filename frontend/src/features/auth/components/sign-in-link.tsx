"use client";

import { usePathname } from "next/navigation";
import { LinkButton } from "@/components/link-button";
import { useText } from "@/lib/i18n/text-provider";

export function SignInLink() {
  const { text } = useText();
  const pathname = usePathname();
  return (
    <LinkButton
      href={{ pathname: "/sign-in", query: { next: pathname } }} variant="outline"
    >
      {text.nav.signIn}
    </LinkButton>
  );
}
