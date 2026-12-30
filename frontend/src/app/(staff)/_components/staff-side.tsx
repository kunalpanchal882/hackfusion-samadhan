import { AccountMenu } from "@/components/layout/account-menu";
import { SideHeading } from "@/components/layout/side-link";
import { SideMenu } from "@/components/layout/side-menu";
import { SideSystem } from "@/features/admin/components/side-system";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { FindCase } from "@/features/cases/components/find-case";
import { SideQueue } from "@/features/casework/components/side-queue";
import { listTasks } from "@/features/casework/queries";
import { countByFilter } from "@/features/casework/task-filter";
import { SideUpdates } from "@/features/notifications/components/side-updates";
import { getText } from "@/lib/i18n/server";

export async function StaffSide() {
  const [user, { text }] = await Promise.all([getUser(), getText()]);
  // The page itself sends guests and citizens away.
  if (!user || user.role === "CITIZEN") return null;
  const { nav, roles } = text.staff;
  const isAdmin = user.role === "ADMIN";
  return (
    <SideMenu
      top={isAdmin ? <SideUpdates /> : <FindCase />}
      footer={
        <AccountMenu
          card
          name={user.name ?? user.email ?? ""}
          note={roles[user.role]}
          links={[{ href: "/account", label: text.nav.profile }]}
        >
          <SignOutItem />
        </AccountMenu>
      }
    >
      {!isAdmin && <SideUpdates />}
      <SideHeading>{isAdmin ? nav.system : nav.today}</SideHeading>
      {isAdmin ? <SideSystem /> : <SideQueue counts={countByFilter(await listTasks())} />}
    </SideMenu>
  );
}
