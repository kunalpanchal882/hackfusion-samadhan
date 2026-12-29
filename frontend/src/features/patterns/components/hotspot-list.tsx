import type { Hotspot } from "@hackfusion/shared";
import { MapPinIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterPills } from "@/components/filter-pills";
import { getText } from "@/lib/i18n/server";
import { HOTSPOT_STATUSES, type HotspotStatus, listHotspots } from "../queries";
import { HotspotCard } from "./hotspot-card";
import { ScanHotspots } from "./scan-hotspots";

export async function HotspotList({
  status,
  canDecide,
  canScan,
}: {
  status: HotspotStatus;
  canDecide: boolean;
  canScan: boolean;
}) {
  const [{ text }, hotspots] = await Promise.all([getText(), listHotspots(status)]);
  const { patterns } = text.staff;
  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{patterns.hotspots}</h2>
          <p className="mt-1 text-muted-foreground">{patterns.hotspotsText}</p>
        </div>
        {canScan && <ScanHotspots />}
      </div>
      <FilterPills
        label={patterns.hotspots}
        pills={HOTSPOT_STATUSES.map((value) => ({
          href: { pathname: "/work/patterns", query: { status: value } },
          label: patterns.statuses[value],
          active: value === status,
        }))}
      />
      {hotspots.length > 0 ? (
        <ul className="stagger-in grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {hotspots.map((hotspot: Hotspot) => (
            <li key={hotspot.id}>
              <HotspotCard hotspot={hotspot} canDecide={canDecide} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyPanel Icon={MapPinIcon} title={patterns.noneHotspots} />
      )}
    </section>
  );
}
