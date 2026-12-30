"use client";

import { GlobeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
    <Select
      value={language}
      disabled={pending}
      items={Object.entries(LANGUAGES).map(([value, { name }]) => ({ value, label: name }))}
      onValueChange={(next) => next && choose(next)}
    >
      <SelectTrigger
        aria-label={text.app.language}
        className="cursor-pointer gap-2 rounded-full border-transparent bg-transparent px-3 font-medium hover:bg-muted data-[size=default]:h-11 dark:bg-transparent dark:hover:bg-muted"
      >
        <GlobeIcon className="size-4" aria-hidden="true" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="end"
        className="rounded-xl p-1 shadow-raised"
      >
        {Object.entries(LANGUAGES).map(([value, { name, tag }]) => (
          <SelectItem
            key={value}
            value={value}
            lang={tag}
            className="min-h-11 cursor-pointer rounded-lg pl-3"
          >
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
