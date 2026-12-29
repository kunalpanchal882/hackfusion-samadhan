import type { Metadata } from "next";
import { ConfirmEmail } from "@/features/notifications/components/confirm-email";

export const metadata: Metadata = { title: "Confirm email" };

export default function ConfirmEmailPage() {
  return <ConfirmEmail />;
}
