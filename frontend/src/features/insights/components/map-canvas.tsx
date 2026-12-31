"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { MapArea } from "@hackfusion/shared";
import { useText } from "@/lib/i18n/text-provider";
import { useDistrictMap } from "../hooks/use-district-map";
import { type TalukaPoint, toSpots } from "../map-areas";
import { MapControls } from "./map-controls";
import { MapMarker } from "./map-marker";
import { SpotMarker } from "./spot-marker";
import { TalukaMarker } from "./taluka-marker";

/** Loaded in the browser only: the map library is large and draws with the graphics card. */
export default function MapCanvas({
  talukas,
  areas,
  chosen,
  onChoose,
}: {
  talukas: TalukaPoint[];
  areas: MapArea[];
  chosen: string | null;
  onChoose: (taluka: string | null) => void;
}) {
  const { text } = useText();
  const labels = text.staff.map;
  const { container, map, zoom, isClose, problem, showDistrict } = useDistrictMap({
    talukas,
    chosen,
    onChoose,
  });
  // With a taluka open, its neighbours stay one circle each.
  const isOpen = (taluka: string) => (chosen ? taluka === chosen : isClose);
  const spots = toSpots(
    areas.filter(({ taluka }) => taluka && isOpen(taluka)),
    zoom,
  );
  const mostInTaluka = Math.max(...talukas.map(({ problems }) => problems));
  const mostInSpot = Math.max(1, ...spots.map(({ problems }) => problems));
  const reset = () => {
    onChoose(null);
    showDistrict();
  };
  return (
    <div className="relative size-full overflow-hidden rounded-2xl">
      <div ref={container} className="size-full" />
      {!map && !problem && (
        <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center bg-muted">
          {text.app.loading}
        </p>
      )}
      {map && <MapControls map={map} onReset={reset} />}
      {map &&
        talukas
          .filter(({ taluka }) => !isOpen(taluka))
          .map((point) => (
            <MapMarker key={point.taluka} map={map} {...point} front={point.problems > 0}>
              <TalukaMarker point={point} most={mostInTaluka} onChoose={onChoose} />
            </MapMarker>
          ))}
      {map &&
        spots.map((spot) => {
          const { taluka, latitude, longitude } = spot;
          return (
            <MapMarker
              key={`${taluka}-${latitude}-${longitude}`}
              map={map}
              latitude={latitude}
              longitude={longitude}
              front
            >
              <SpotMarker
                spot={spot}
                most={mostInSpot}
                onCloser={() => map.easeTo({ center: [longitude, latitude], zoom: zoom + 2 })}
              />
            </MapMarker>
          );
        })}
      {problem && (
        <p
          role="status"
          className="absolute bottom-3 left-3 z-30 max-w-48 rounded-xl bg-card px-4 py-2 text-sm shadow-raised"
        >
          {problem === "drawing" ? labels.noDrawing : labels.noStreets}
        </p>
      )}
    </div>
  );
}
