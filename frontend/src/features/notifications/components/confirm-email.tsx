"use client";

import { MailCheckIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LinkButton } from "@/components/link-button";
import { useText } from "@/lib/i18n/text-provider";
import { confirmEmail } from "../actions";

type State = "confirming" | "confirmed" | "confirmFailed";

/** The link carries its token after `#`, which browsers never send to a server or a log. */
export function ConfirmEmail() {
  const { text } = useText();
  const [state, setState] = useState<State>("confirming");

  const started = useRef(false);

  useEffect(() => {
    // The token works once, and React may run an effect twice.
    if (started.current) return;
    started.current = true;
    const link = new URLSearchParams(window.location.hash.slice(1));
    confirmEmail(link.get("email") ?? "", link.get("token") ?? "").then(
      () => setState("confirmed"),
      () => setState("confirmFailed"),
    );
  }, []);

  return (
    <div className="grid justify-items-start gap-4">
      <MailCheckIcon className="size-8" aria-hidden="true" />
      <h1 className="text-2xl font-semibold" role="status">
        {text.profile[state]}
      </h1>
      <LinkButton href="/profile">
        {text.profile.toProfile}
      </LinkButton>
    </div>
  );
}
