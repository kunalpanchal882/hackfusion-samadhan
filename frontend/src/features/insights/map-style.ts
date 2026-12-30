import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import type { TalukaPoint } from "./map-areas";
import nanded from "./data/nanded.json";

/** Free street maps from OpenStreetMap data. No key and no account. */
export const streetStyle = (dark: boolean) =>
  `https://tiles.openfreemap.org/styles/${dark ? "dark" : "liberty"}`;

/** The source of the streets in both street styles. */
export const STREETS = "openmaptiles";
export const FILL = "taluka-fill";
export const CHOSEN = "taluka-chosen";
export const HOVERED = "taluka-hovered";

/** From this zoom on, the street map names towns. Further out, our taluka names are enough. */
const TOWN_NAMES_ZOOM = 9.4;

interface Borders {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    /** One `outside` shape that covers everything around the district, and 16 talukas. */
    properties: { kind: string; taluka?: string };
    geometry: { type: "Polygon"; coordinates: [longitude: number, latitude: number][][] };
  }[];
}

/** Simplified from OpenStreetMap (ODbL). */
const borders = nanded as unknown as Borders;

type Bounds = [west: number, south: number, east: number, north: number];

/** Of one taluka, or of the whole district. */
export function boundsOf(taluka: string | null): Bounds {
  const points = borders.features
    .filter(({ properties }) => (taluka ? properties.taluka === taluka : properties.taluka))
    .flatMap(({ geometry }) => geometry.coordinates[0]);
  const longitudes = points.map(([longitude]) => longitude);
  const latitudes = points.map(([, latitude]) => latitude);
  return [
    Math.min(...longitudes),
    Math.min(...latitudes),
    Math.max(...longitudes),
    Math.max(...latitudes),
  ];
}

const isTaluka = (taluka: string | null) => ["==", ["get", "taluka"], taluka ?? ""];
export const talukaFilter = (taluka: string | null) =>
  isTaluka(taluka) as NonNullable<Extract<LayerSpecification, { type: "line" }>["filter"]>;

/** Stronger blue for more problems. Close by it fades, because then the streets matter more. */
export function shading(talukas: TalukaPoint[]) {
  const most = Math.max(1, ...talukas.map(({ problems }) => problems));
  const busy = talukas.filter(({ problems }) => problems > 0);
  if (busy.length === 0) return 0;
  const strength = (share: number) => [
    "match",
    ["get", "taluka"],
    ...busy.flatMap(({ taluka, problems }) => [
      taluka,
      share * (0.15 + 0.4 * (problems / most)),
    ]),
    0,
  ];
  return ["interpolate", ["linear"], ["zoom"], 8.5, strength(1), 10.5, strength(0.35)];
}

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function ourLayers(): LayerSpecification[] {
  const source = "nanded";
  const round = { "line-join": "round" } as const;
  return [
    {
      id: "outside",
      source,
      type: "fill",
      filter: ["==", ["get", "kind"], "outside"],
      paint: { "fill-color": token("--background"), "fill-opacity": 0.6 },
    },
    {
      id: FILL,
      source,
      type: "fill",
      filter: ["==", ["get", "kind"], "taluka"],
      paint: { "fill-color": token("--chart-1"), "fill-opacity": 0 },
    },
    {
      id: "taluka-border",
      source,
      type: "line",
      filter: ["==", ["get", "kind"], "taluka"],
      layout: round,
      paint: { "line-color": token("--chart-3"), "line-width": 1.2 },
    },
    {
      id: "district-border",
      source,
      type: "line",
      filter: ["==", ["get", "kind"], "outside"],
      layout: round,
      paint: { "line-color": token("--primary"), "line-width": 2 },
    },
    ...[HOVERED, CHOSEN].map((id): LayerSpecification => ({
      id,
      source,
      type: "line",
      filter: talukaFilter(null),
      layout: round,
      paint: { "line-color": token("--primary"), "line-width": id === CHOSEN ? 3.5 : 2 },
    })),
  ];
}

/** Our borders alone. They show at once, and stay when the street map cannot load. */
export const bordersOnly = (): StyleSpecification => ({
  version: 8,
  sources: { nanded: { type: "geojson", data: borders } },
  layers: [
    { id: "ground", type: "background", paint: { "background-color": token("--card") } },
    ...ourLayers(),
  ],
});

/** Puts our layers on a street map, and keeps the shading and filters that are on now. */
export function onStreets(
  previous: StyleSpecification | undefined,
  streets: StyleSpecification,
): StyleSpecification {
  const ours = ourLayers().map((layer) => {
    const now = previous?.layers.find(({ id }) => id === layer.id);
    if (!now) return layer;
    return { ...now, paint: { ...now.paint, ...colours(layer) } } as LayerSpecification;
  });
  return {
    ...streets,
    sources: { ...streets.sources, ...bordersOnly().sources },
    layers: [...streets.layers.map(readable), ...ours],
  };
}

const colours = ({ paint }: LayerSpecification) =>
  Object.fromEntries(Object.entries(paint ?? {}).filter(([name]) => name.endsWith("-color")));

/**
 * The map draws letters one by one, which breaks Hindi and Marathi words. So the street map uses
 * Latin names only. Our own names are page text and appear in the reader's language.
 */
function readable(layer: LayerSpecification): LayerSpecification {
  if (layer.type !== "symbol") return layer;
  const field = JSON.stringify(layer.layout?.["text-field"] ?? "");
  const isTown = /^(label|place)_/.test(layer.id);
  return {
    ...layer,
    ...(isTown && { minzoom: Math.max(layer.minzoom ?? 0, TOWN_NAMES_ZOOM) }),
    layout: {
      ...layer.layout,
      ...(field.includes("name:latin") && {
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name_en"], ""],
      }),
    },
  };
}
