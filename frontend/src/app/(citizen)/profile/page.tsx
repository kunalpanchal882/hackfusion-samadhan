import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignInFirst } from "@/components/sign-in-first";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getVisitor } from "@/features/auth/queries";
import { ChannelSettings } from "@/features/notifications/components/channel-settings";
import { listChannels } from "@/features/notifications/queries";
import { ProfileFrame } from "@/features/settings/components/profile-frame";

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
  return (
    <ProfileFrame user={user} signOut={<SignOutButton />}>
      <ChannelSettings saved={await listChannels()} panel />
    </ProfileFrame>
  );
}
