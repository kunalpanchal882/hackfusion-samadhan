"use client";

import type { Map as StreetMap } from "maplibre-gl";
import { MaximizeIcon, MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";

export function MapControls({ map, onReset }: { map: StreetMap; onReset: () => void }) {
  const { map: labels } = useText().text.staff;
  return (
    <div className="absolute top-3 left-3 z-30 grid gap-2">
      {[
        { label: labels.zoomIn, Icon: PlusIcon, act: () => map.zoomIn() },
        { label: labels.zoomOut, Icon: MinusIcon, act: () => map.zoomOut() },
        { label: labels.district, Icon: MaximizeIcon, act: onReset },
      ].map(({ label, Icon, act }) => (
        <Button
          key={label}
          variant="outline"
          size="icon"
          aria-label={label}
          title={label}
          onClick={act}
          className="shadow-soft dark:bg-card"
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
}
