import type { Language } from "@hackfusion/shared";
import { RequestError } from "../api/request-error";
import { LANGUAGES } from "./language";

/** What to tell a person about a failed request, in their language. */
export function errorText(error: unknown, language: Language): string {
  const { errors } = LANGUAGES[language].text;
  if (!(error instanceof RequestError)) return errors.generic;
  switch (error.status) {
    case 0:
      return errors.offline;
    case 401:
      return errors.signIn;
    case 429:
      return errors.tooMany;
  }
  // The API explains refusals in English only.
  if (language === "EN" && error.status < 500) return error.message;
  return error.status === 409 ? errors.changed : errors.generic;
}
