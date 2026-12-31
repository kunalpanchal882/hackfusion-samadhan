"use client";

import { useEffect } from "react";

/** Starts `public/sw.js`. Not during development, where it would hide a stopped server. */
export function OfflineWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Without it the app works the same, only without our own page when offline.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
  }, []);
  return null;
}
