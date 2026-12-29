import { Suspense } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { StaffNav } from "@/components/layout/staff-nav";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { LiveUpdates } from "@/features/notifications/components/live-updates";
import { UpdatesBell } from "@/features/notifications/components/updates-bell";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { getText } from "@/lib/i18n/server";

export default function StaffLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader
        home="/work"
        nav={
          <Suspense>
            <Nav placement="header" />
          </Suspense>
        }
      >
        <Suspense>
          <Account />
        </Suspense>
      </SiteHeader>
      <main id="content" className="flex flex-1 flex-col pb-20 md:pb-0">
        {children}
      </main>
      <Suspense>
        <Nav placement="bottom" />
      </Suspense>
    </div>
  );
}

async function Nav({ placement }: { placement: "header" | "bottom" }) {
  const user = await getUser();
  // The page itself sends guests and citizens away.
  if (!user || user.role === "CITIZEN") return null;
  return <StaffNav placement={placement} role={user.role} />;
}

async function Account() {
  const [user, { text }] = await Promise.all([getUser(), getText()]);
  if (!user) return null;
  return (
    <>
      <LiveUpdates />
      <div className="max-md:hidden">
        <LanguageSwitch signedIn />
      </div>
      <UpdatesBell />
      <AccountMenu
        name={user.name ?? user.email ?? ""}
        links={[
          { href: "/work/updates", label: text.nav.updates },
          { href: "/account", label: text.nav.profile },
        ]}
      >
        <SignOutItem />
      </AccountMenu>
    </>
  );
}
