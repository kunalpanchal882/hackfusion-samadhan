import { type ExpressionSpecification, Map as StreetMap, setWorkerUrl } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { useIsDark } from "@/hooks/use-is-dark";
import { useText } from "@/lib/i18n/text-provider";
import type { TalukaPoint } from "../map-areas";
import * as style from "../map-style";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** How much closer than the whole district before single villages show. */
const CLOSE = 1;
const PADDING = 24;

/** Owns the drawing: the street map, borders, shading and camera. */
export function useDistrictMap({
  talukas,
  chosen,
  onChoose,
}: {
  talukas: TalukaPoint[];
  chosen: string | null;
  onChoose: (taluka: string) => void;
}) {
  const dark = useIsDark();
  const { text } = useText();
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<StreetMap | null>(null);
  const [zoom, setZoom] = useState(0);
  const [problem, setProblem] = useState<"streets" | "drawing" | null>(null);
  const choose = useRef(onChoose);
  useEffect(() => {
    choose.current = onChoose;
  }, [onChoose]);

  const { gestures } = text.staff.map;
  useEffect(() => {
    if (!container.current) return;
    let created: StreetMap;
    try {
      created = createMap(container.current, gestures);
    } catch {
      // The device cannot draw maps. The list beside the map has the same numbers.
      queueMicrotask(() => setProblem("drawing"));
      return;
    }
    created.on("zoomend", () => setZoom(created.getZoom()));
    created.on("click", style.FILL, ({ features }) => {
      const taluka: unknown = features?.[0]?.properties.taluka;
      if (typeof taluka === "string") choose.current(taluka);
    });
    created.on("mousemove", style.FILL, ({ features }) => {
      created.getCanvas().style.cursor = "pointer";
      const taluka: unknown = features?.[0]?.properties.taluka;
      created.setFilter(style.HOVERED, style.talukaFilter(String(taluka ?? "")));
    });
    created.on("mouseleave", style.FILL, () => {
      created.getCanvas().style.cursor = "";
      created.setFilter(style.HOVERED, style.talukaFilter(null));
    });
    created.on("error", () => setProblem("streets"));
    // One lost tile is not worth a lasting message.
    created.on("idle", () => {
      if (created.getSource(style.STREETS) && created.isSourceLoaded(style.STREETS)) setProblem(null);
    });
    created.once("load", () => setMap(created));
    return () => {
      setMap(null);
      created.remove();
    };
  }, [gestures]);

  useEffect(() => {
    map?.setStyle(style.streetStyle(dark), { transformStyle: style.onStreets });
  }, [map, dark]);

  useEffect(() => {
    const opacity = style.shading(talukas) as number | ExpressionSpecification;
    map?.setPaintProperty(style.FILL, "fill-opacity", opacity);
  }, [map, talukas]);

  useEffect(() => {
    map?.setFilter(style.CHOSEN, style.talukaFilter(chosen));
    map?.fitBounds(style.boundsOf(chosen), { padding: PADDING });
  }, [map, chosen]);

  /** Also when only the camera moved and no taluka is chosen. */
  const showDistrict = () => map?.fitBounds(style.boundsOf(null), { padding: PADDING });

  const wholeZoom = map?.cameraForBounds(style.boundsOf(null), { padding: PADDING })?.zoom ?? 0;
  return { container, map, showDistrict, problem, zoom, isClose: zoom > wholeZoom + CLOSE };
}

function createMap(
  container: HTMLElement,
  gestures: { computer: string; mac: string; phone: string },
) {
  const map = new StreetMap({
    container,
    style: style.bordersOnly(),
    bounds: style.boundsOf(null),
    fitBoundsOptions: { padding: PADDING },
    // Room around the district, so nobody gets lost far away from it.
    maxBounds: [74.5, 16.5, 80.9, 21.8],
    maxZoom: 16,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // The page must still scroll when the pointer or a finger is on the map.
    cooperativeGestures: true,
    attributionControl: { compact: true },
    locale: {
      "CooperativeGesturesHandler.WindowsHelpText": gestures.computer,
      "CooperativeGesturesHandler.MacHelpText": gestures.mac,
      "CooperativeGesturesHandler.MobileHelpText": gestures.phone,
    },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  return map;
}
