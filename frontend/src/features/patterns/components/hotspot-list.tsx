import type { Hotspot } from "@hackfusion/shared";
import { MapPinIcon } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { FilterSelect } from "@/components/forms/filter-select";
import { EmptyPanel } from "@/components/empty-panel";
import { getText } from "@/lib/i18n/server";
import { HOTSPOT_STATUSES, type HotspotStatus, listHotspots } from "../queries";
import { HotspotRow } from "./hotspot-row";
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
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <MapPinIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
            {patterns.hotspots} ({hotspots.length})
          </h2>
          <p className="mt-1 text-muted-foreground">{patterns.hotspotsText}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44">
            <FilterSelect
              compact label={text.cases.statusHeading} name="status"
              empty={patterns.statuses.PROPOSED}
              value={status === "PROPOSED" ? "" : status}
              options={HOTSPOT_STATUSES.filter((value) => value !== "PROPOSED").map((value) => ({
                value, label: patterns.statuses[value],
              }))}
            />
          </div>
          {canScan && <ScanHotspots />}
        </div>
      </div>
      {hotspots.length > 0 ? (
        <DataTable label={patterns.hotspots} columns={[
          { label: text.staff.map.place, className: "w-[45%] md:w-1/3" },
          { label: patterns.inspection },
        ]}>
          {hotspots.map((hotspot: Hotspot) => (
            <HotspotRow key={hotspot.id} hotspot={hotspot} canDecide={canDecide} />
          ))}
        </DataTable>
      ) : (
        <EmptyPanel Icon={MapPinIcon} title={patterns.noneHotspots} />
      )}
    </section>
  );
}
