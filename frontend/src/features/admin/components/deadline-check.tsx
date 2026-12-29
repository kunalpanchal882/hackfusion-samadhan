"use client";

import { useState } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { useText } from "@/lib/i18n/text-provider";
import { checkDeadlines } from "../actions";

/** The server also checks every minute. This saves the wait after moving the clock. */
export function DeadlineCheck() {
  const { admin } = useText().text.staff;
  const [done, setDone] = useState(false);
  return (
    <>
      <ActionButton
        label={admin.checkDeadlines}
        variant="outline"
        size="compact"
        action={async () => {
          setDone(false);
          await checkDeadlines();
          setDone(true);
        }}
      />
      {done && (
        <p role="status" className="text-sm text-success">
          {admin.checked}
        </p>
      )}
    </>
  );
}
