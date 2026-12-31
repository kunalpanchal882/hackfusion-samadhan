"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { signOut } from "../actions";

export function SignOutButton() {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <div className="grid justify-items-start gap-3">
      <Button
        variant="ghost"
        size="compact"
        disabled={pending}
        onClick={() =>
          run(async () => {
            await signOut();
            router.replace("/");
            // Drops the pages of this account that the browser still holds.
            router.refresh();
          })
        }
      >
        <LogOutIcon aria-hidden="true" />
        {text.signIn.signOut}
      </Button>
      <FormError error={error} />
    </div>
  );
}
