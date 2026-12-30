"use client";

import { type Map as StreetMap, Marker } from "maplibre-gl";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Keeps page content on a point of the map. */
export function MapMarker({
  map,
  latitude,
  longitude,
  front = false,
  children,
}: {
  map: StreetMap;
  latitude: number;
  longitude: number;
  /** Above the names of quiet places. */
  front?: boolean;
  children: ReactNode;
}) {
  const [element] = useState(() => document.createElement("div"));
  useEffect(() => {
    const marker = new Marker({ element }).setLngLat([longitude, latitude]).addTo(map);
    // The library calls it an image named "Map marker", which would hide the button inside.
    element.classList.add("hover:z-20", "focus-within:z-20");
    element.classList.toggle("z-10", front);
    element.removeAttribute("role");
    element.removeAttribute("aria-label");
    return () => {
      marker.remove();
    };
  }, [map, element, latitude, longitude, front]);
  // The library sets its own font on everything inside the map.
  return createPortal(<div className="font-sans">{children}</div>, element);
}
