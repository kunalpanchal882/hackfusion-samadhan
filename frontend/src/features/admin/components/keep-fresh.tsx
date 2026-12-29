"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reloads the page data while something is changing by itself, such as a code to scan. */
export function KeepFresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return null;
}
