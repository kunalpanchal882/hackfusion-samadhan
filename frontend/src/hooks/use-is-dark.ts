import { useSyncExternalStore } from "react";

/** For drawings that take colours as values, such as the map. Everything else uses tokens. */
export function useIsDark() {
  return useSyncExternalStore(subscribe, isDark, () => false);
}

const isDark = () => document.documentElement.classList.contains("dark");

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}
