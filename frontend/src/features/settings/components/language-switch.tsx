"use client";

import { GlobeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { isLanguage, LANGUAGE_COOKIE, LANGUAGES } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { updateProfile } from "../actions";

const YEAR = 31_536_000;

export function LanguageSwitch({ signedIn }: { signedIn: boolean }) {
  const { language, text } = useText();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: string) {
    if (!isLanguage(next)) return;
    document.cookie = `${LANGUAGE_COOKIE}=${next}; path=/; max-age=${YEAR}; samesite=lax`;
    startTransition(async () => {
      // Messages by SMS and WhatsApp use the account's language. The page changes either way.
      if (signedIn) await updateProfile({ language: next }).catch(() => null);
      startTransition(() => router.refresh());
    });
  }

  return (
    <label className="relative flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors duration-200 hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <GlobeIcon className="size-4" aria-hidden="true" />
      <span className="sr-only">{text.app.language}</span>
      <select
        value={language}
        disabled={pending}
        onChange={(event) => choose(event.target.value)}
        className="min-h-11 cursor-pointer bg-transparent outline-none"
      >
        {Object.entries(LANGUAGES).map(([value, { name, tag }]) => (
          <option key={value} value={value} lang={tag}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
