import { Suspense } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { CitizenNav } from "@/components/layout/citizen-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { LiveUpdates } from "@/features/notifications/components/live-updates";
import { UnreadBadge } from "@/features/notifications/components/unread-badge";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { getText } from "@/lib/i18n/server";

export default function CitizenLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader nav={<CitizenNav placement="header" updatesBadge={<UnreadBadge />} />}>
        <Suspense>
          <Account />
        </Suspense>
      </SiteHeader>
      <main id="content" className="flex flex-1 flex-col pb-20 md:pb-0">
        {children}
      </main>
      <CitizenNav placement="bottom" updatesBadge={<UnreadBadge />} />
    </div>
  );
}

async function Account() {
  const [user, { text }] = await Promise.all([getUser(), getText()]);
  return (
    <>
      <LanguageSwitch signedIn={user !== null} />
      {user ? (
        <>
          <LiveUpdates />
          <div className="hidden md:block">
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
        <SignInLink />
      )}
    </>
  );
}
