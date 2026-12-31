"use client";

import { WifiOffIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useText } from "@/lib/i18n/text-provider";

function onConnectionChange(listener: () => void) {
  addEventListener("online", listener);
  addEventListener("offline", listener);
  return () => {
    removeEventListener("online", listener);
    removeEventListener("offline", listener);
  };
}

/** Says that the connection is gone while a page is open. */
export function OfflineNotice() {
  const { text } = useText();
  const online = useSyncExternalStore(onConnectionChange, () => navigator.onLine, () => true);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 top-[calc(0.5rem+env(safe-area-inset-top))] z-50 flex justify-center">
      {!online && (
        <p className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-ink-foreground shadow-raised">
          <WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
          {text.install.offlineTitle}
        </p>
      )}
    </div>
  );
}
