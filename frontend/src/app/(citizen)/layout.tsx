import { Suspense } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { AppShell } from "@/components/layout/app-shell";
import { CitizenNav } from "@/components/layout/citizen-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { LiveUpdates } from "@/features/notifications/components/live-updates";
import { UnreadBadge } from "@/features/notifications/components/unread-badge";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { ThemeSwitch } from "@/features/settings/components/theme-switch";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { CitizenSide } from "./_components/citizen-side";

export default function CitizenLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      header={
        <SiteHeader nav={<CitizenNav placement="header" updatesBadge={<UnreadBadge />} />}>
          <Suspense>
            <Account />
          </Suspense>
        </SiteHeader>
      }
      side={
        <Suspense>
          <CitizenSide />
        </Suspense>
      }
      bottom={<CitizenNav placement="bottom" updatesBadge={<UnreadBadge />} />}
    >
      {children}
    </AppShell>
  );
}

async function Account() {
  const [user, { text }] = await Promise.all([getUser(), getText()]);
  return (
    <>
      <LanguageSwitch signedIn={user !== null} />
      {/* On a phone, someone who is signed in finds it in the profile. */}
      <div className={cn(user && "max-md:hidden")}><ThemeSwitch /></div>
      {user ? (
        <>
          <LiveUpdates />
          <div className="max-md:hidden">
            <AccountMenu
              name={user.name ?? ""}
              links={[
                { href: "/complaints", label: text.nav.complaints },
                { href: "/updates", label: text.nav.updates },
                { href: "/profile", label: text.nav.profile },
              ]}
            >
              <SignOutItem />
            </AccountMenu>
          </div>
        </>
      ) : (
        // On a phone, Complaints and Profile in the bottom bar lead to signing in.
        <div className="max-md:hidden">
          <SignInLink />
        </div>
      )}
    </>
  );
}
