"use client";

import { ErrorPanel } from "@/components/layout/error-panel";

export default function CitizenError({ retry }: { error: Error; retry: () => void }) {
  return <ErrorPanel onRetry={retry} />;
}
