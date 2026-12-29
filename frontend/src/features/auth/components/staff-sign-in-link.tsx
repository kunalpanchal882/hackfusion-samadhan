"use client";

import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";

export function StaffSignInLink() {
  const { text } = useText();
  return (
    <Link
      href="/staff/sign-in"
      className="mt-6 flex min-h-11 w-fit items-center text-sm font-medium underline underline-offset-4"
    >
      {text.staff.signIn.staffLink}
    </Link>
  );
}
