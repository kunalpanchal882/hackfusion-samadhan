import type { Language } from "@hackfusion/shared";
import { en, type Text } from "./messages/en";
import { hi } from "./messages/hi";
import { mr } from "./messages/mr";

export const LANGUAGE_COOKIE = "samadhan_language";

export const LANGUAGES: Record<
  Language,
  { name: string; tag: string; locale: string; text: Text }
> = {
  EN: { name: "English", tag: "en", locale: "en-IN", text: en },
  HI: { name: "हिन्दी", tag: "hi", locale: "hi-IN", text: hi },
  MR: { name: "मराठी", tag: "mr", locale: "mr-IN", text: mr },
};

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.hasOwn(LANGUAGES, value);
}

/** The saved choice, or else the first supported language of the browser. */
export function pickLanguage(
  saved: string | undefined,
  acceptLanguage: string | null,
): Language {
  if (isLanguage(saved)) return saved;
  for (const part of acceptLanguage?.split(",") ?? []) {
    const code = part.trim().slice(0, 2).toUpperCase();
    if (isLanguage(code)) return code;
  }
  return "EN";
}

/** Fills `{name}` placeholders. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name) => values[name] ?? slot);
}

/** A calendar date in India, whatever the clock of the device says. */
export function formatDate(
  value: string,
  language: Language,
  withTime = false,
): string {
  return new Intl.DateTimeFormat(LANGUAGES[language].locale, {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    ...(withTime && { timeStyle: "short" }),
  }).format(new Date(value));
}

/** "Water, Roads and Electricity" in the reader's language. */
export const joinNames = (names: string[], language: Language) =>
  new Intl.ListFormat(LANGUAGES[language].locale, { type: "conjunction" }).format(names);

/** How forms, addresses and the API write a calendar date. */
export const DATE_FORMAT = "yyyy-MM-dd";

/** Today's date in India. Only for code that runs after the page has loaded. */
export const todayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
