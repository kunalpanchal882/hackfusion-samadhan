import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignInFirst } from "@/components/sign-in-first";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getVisitor } from "@/features/auth/queries";
import { ChannelSettings } from "@/features/notifications/components/channel-settings";
import { listChannels } from "@/features/notifications/queries";
import { NameForm } from "@/features/settings/components/name-form";
import { formatPhone } from "@/lib/phone";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await getVisitor();
  if (!user) return <SignInFirst page="profile" />;
  const { text } = await getText();
  return (
    <PageFrame title={text.profile.title} note={user.phone && formatPhone(user.phone)} narrow className="grid gap-10">
      <NameForm name={user.name ?? ""} />
      <ChannelSettings saved={await listChannels()} />
      <SignOutButton />
    </PageFrame>
  );
}
