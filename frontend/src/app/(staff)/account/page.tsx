import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { NameForm } from "@/features/settings/components/name-form";
import { ThemeSwitch } from "@/features/settings/components/theme-switch";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Profile" };

export default function AccountPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const user = await requireStaff("/account", STAFF_ROLES);
  const { text } = await getText();
  return (
    <PageFrame title={text.profile.title} note={`${text.staff.roles[user.role]} · ${user.email}`} narrow className="grid gap-10">
      <NameForm name={user.name ?? ""} />
      <div className="-ml-3 flex flex-wrap gap-2 justify-self-start">
        <LanguageSwitch signedIn />
        <ThemeSwitch labelled />
      </div>
      <SignOutButton />
    </PageFrame>
  );
}
