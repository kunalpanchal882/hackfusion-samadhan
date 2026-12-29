"use client";

import { useRouter } from "next/navigation";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useText } from "@/lib/i18n/text-provider";
import { signOut } from "../actions";

/** For the account menu. */
export function SignOutItem() {
  const { text } = useText();
  const router = useRouter();
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        className="min-h-11 rounded-none px-4 text-sm"
        onClick={async () => {
          // Offline, the session stays and the page simply loads signed in again.
          await signOut().catch(() => null);
          router.replace("/");
          router.refresh();
        }}
      >
        {text.signIn.signOut}
      </DropdownMenuItem>
    </>
  );
}
