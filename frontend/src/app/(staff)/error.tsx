"use client";

import { ErrorPanel } from "@/components/layout/error-panel";

export default function StaffError({ retry }: { error: Error; retry: () => void }) {
  return <ErrorPanel onRetry={retry} />;
}
