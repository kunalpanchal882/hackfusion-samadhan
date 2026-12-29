"use client";

import type { Language } from "@hackfusion/shared";
import { createContext, type ReactNode, use, useEffect } from "react";
import { LANGUAGES } from "./language";

const LanguageContext = createContext<Language>("EN");

/** Gives Client Components the language the server chose. */
export function TextProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  // The page frame is prerendered without a language. Screen readers need the right one.
  useEffect(() => {
    document.documentElement.lang = LANGUAGES[language].tag;
  }, [language]);
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useText() {
  const language = use(LanguageContext);
  return { language, text: LANGUAGES[language].text };
}
