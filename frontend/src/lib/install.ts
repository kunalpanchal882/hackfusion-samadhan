/** Chrome's offer to install the site. Not in TypeScript's own types, because it is not a standard. */
interface InstallOffer extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    samadhanInstall?: InstallOffer | null;
  }
}

/** "offer": one tap installs it. "manual": Safari on iPhone and iPad, where only its own menu can. */
export type InstallWay = "offer" | "manual" | "none";

const CHANGE_EVENT = "samadhan-install";

/** Runs in <head>, because the browser can make its offer before React has started. */
export const INSTALL_SCRIPT = `(() => {
  const set = (offer) => { window.samadhanInstall = offer; dispatchEvent(new Event("${CHANGE_EVENT}")); };
  addEventListener("beforeinstallprompt", set);
  addEventListener("appinstalled", () => set(null));
})()`;

export function onInstallChange(listener: () => void) {
  addEventListener(CHANGE_EVENT, listener);
  return () => removeEventListener(CHANGE_EVENT, listener);
}

export function installWay(): InstallWay {
  if (matchMedia("(display-mode: standalone)").matches) return "none";
  if (window.samadhanInstall) return "offer";
  const { userAgent, maxTouchPoints } = navigator;
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  return apple ? "manual" : "none";
}

/** An offer works once. */
export async function acceptInstall() {
  await window.samadhanInstall?.prompt();
  window.samadhanInstall = null;
  dispatchEvent(new Event(CHANGE_EVENT));
}
