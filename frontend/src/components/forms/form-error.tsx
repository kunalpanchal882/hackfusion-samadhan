"use client";

import { errorText } from "@/lib/i18n/error-text";
import { useText } from "@/lib/i18n/text-provider";

/** Shows a failed request in the reader's language. */
export function FormError({ error }: { error: unknown }) {
  const { language } = useText();
  if (!error) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-danger-tint px-4 py-3 text-sm text-destructive"
    >
      {errorText(error, language)}
    </p>
  );
}
