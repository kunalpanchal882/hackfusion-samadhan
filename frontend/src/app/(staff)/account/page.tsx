import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { NameForm } from "@/features/settings/components/name-form";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Profile" };

export default function AccountPage() {
  return (
    <Suspense fallback={<PageSkeleton narrow />}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const user = await requireStaff("/account", STAFF_ROLES);
  const { text } = await getText();
  return (
    <PageFrame narrow className="grid gap-10">
      <div>
        <h1 className="text-3xl font-bold">{text.profile.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {text.staff.roles[user.role]} · {user.email}
        </p>
      </div>
      <NameForm name={user.name ?? ""} />
      <div className="-ml-3 justify-self-start">
        <LanguageSwitch signedIn />
      </div>
      <SignOutButton />
    </PageFrame>
  );
}
