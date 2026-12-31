import { WrenchIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MoreDetails } from "@/components/more-details";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Connections } from "@/features/admin/components/connections";
import { DemoClock } from "@/features/admin/components/demo-clock";
import { Problems } from "@/features/admin/components/problems";
import { WhatsAppAccount } from "@/features/admin/components/whatsapp-account";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { ProfileFrame } from "@/features/settings/components/profile-frame";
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
    <ProfileFrame user={user} signOut={<SignOutButton />}>
      {user.role === "ADMIN" && (
        <>
          <WhatsAppAccount />
          <section className="rounded-2xl bg-card p-4 shadow-soft sm:p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <WrenchIcon className="size-5 text-primary" aria-hidden="true" />
              {text.profile.system}
            </h2>
            <div className="mt-2 divide-y">
              <MoreDetails label={text.staff.admin.serviceTitle}>
                <div className="grid gap-4 pb-4">
                  <Problems />
                  <Connections compact />
                </div>
              </MoreDetails>
              <MoreDetails label={text.common.demoTools}>
                <DemoClock />
              </MoreDetails>
            </div>
          </section>
        </>
      )}
    </ProfileFrame>
  );
}
