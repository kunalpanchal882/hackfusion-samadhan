import { cookies, headers } from "next/headers";
import { LANGUAGE_COOKIE, LANGUAGES, pickLanguage } from "./language";

/** Language and text for a Server Component. */
export async function getText() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const language = pickLanguage(
    cookieStore.get(LANGUAGE_COOKIE)?.value,
    headerStore.get("accept-language"),
  );
  return { language, text: LANGUAGES[language].text };
}
