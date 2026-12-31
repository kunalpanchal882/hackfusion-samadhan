import { Suspense } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { AppShell } from "@/components/layout/app-shell";
import { SiteHeader } from "@/components/layout/site-header";
import { StaffNav } from "@/components/layout/staff-nav";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { countMatches } from "@/features/patterns/queries";
import { LiveUpdates } from "@/features/notifications/components/live-updates";
import { UpdatesBell } from "@/features/notifications/components/updates-bell";
import { DemoVotes } from "@/features/reveals/components/demo-votes";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { ThemeSwitch } from "@/features/settings/components/theme-switch";
import { getText } from "@/lib/i18n/server";
import { StaffSide } from "./_components/staff-side";

export default function StaffLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      header={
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
      }
      side={
        <Suspense>
          <StaffSide />
        </Suspense>
      }
      bottom={
        <Suspense>
          <Nav placement="bottom" />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}

async function Nav({ placement }: { placement: "header" | "bottom" }) {
  const user = await getUser();
  // The page itself sends guests and citizens away.
  if (!user || user.role === "CITIZEN") return null;
  const waiting = user.role === "ADMIN" ? 0 : await countMatches();
  return <StaffNav placement={placement} role={user.role} waitingMatches={waiting} />;
}

async function Account() {
  const [user, { text }] = await Promise.all([getUser(), getText()]);
  if (!user) return null;
  const { nav } = text.staff;
  return (
    <>
      <LiveUpdates />
      {user.role !== "CITIZEN" && user.role !== "OFFICER" && <DemoVotes />}
      <div className="flex max-lg:hidden">
        <LanguageSwitch signedIn />
        <ThemeSwitch />
      </div>
      <UpdatesBell />
      <AccountMenu
        name={user.name ?? user.email ?? ""}
        links={[
          { href: "/work/updates", label: text.nav.updates },
          ...(user.role === "ADMIN"
            ? ([
                { href: "/admin/policies", label: nav.policy },
                { href: "/admin/activity", label: nav.activity },
              ] as const)
            : []),
          { href: "/account", label: text.nav.profile },
        ]}
      >
        <SignOutItem />
      </AccountMenu>
    </>
  );
}
