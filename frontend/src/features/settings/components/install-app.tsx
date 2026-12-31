"use client";

import { SmartphoneIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { acceptInstall, installWay, onInstallChange } from "@/lib/install";

/** Offers the app where the device can install it. Nothing once it is installed. */
export function InstallApp() {
  const { install } = useText().text;
  const way = useSyncExternalStore(onInstallChange, installWay, () => "none" as const);
  if (way === "none") return null;
  return (
    <div className="mt-2 grid gap-2 border-t pt-3">
      <h3 className="flex items-center gap-2 text-sm font-medium">
        <SmartphoneIcon className="size-4 text-primary" aria-hidden="true" />
        {install.title}
      </h3>
      <p className="text-sm text-muted-foreground">{way === "manual" ? install.manual : install.text}</p>
      {way === "offer" && (
        <Button variant="secondary" className="min-h-11 w-full" onClick={() => void acceptInstall()}>
          {install.action}
        </Button>
      )}
    </div>
  );
}
