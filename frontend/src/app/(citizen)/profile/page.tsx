import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireUser } from "@/features/auth/queries";
import { ChannelSettings } from "@/features/notifications/components/channel-settings";
import { listChannels } from "@/features/notifications/queries";
import { NameForm } from "@/features/settings/components/name-form";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton narrow />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await requireUser("/profile");
  const { text } = await getText();
  return (
    <PageFrame narrow className="grid gap-10">
      <div>
        <h1 className="text-3xl font-bold">{text.profile.title}</h1>
        <p className="mt-1 text-muted-foreground">{user.phone ?? user.email}</p>
      </div>
      <NameForm name={user.name ?? ""} />
      {user.role === "CITIZEN" && <ChannelSettings saved={await listChannels()} />}
      <SignOutButton />
    </PageFrame>
  );
}
