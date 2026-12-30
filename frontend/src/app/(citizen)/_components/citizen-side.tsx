import { PlusIcon } from "lucide-react";
import { AccountMenu } from "@/components/layout/account-menu";
import { SideHeading } from "@/components/layout/side-link";
import { SideMenu } from "@/components/layout/side-menu";
import { LinkButton } from "@/components/link-button";
import { SignOutItem } from "@/features/auth/components/sign-out-item";
import { getUser } from "@/features/auth/queries";
import { SideCases } from "@/features/cases/components/side-cases";
import { listCases } from "@/features/cases/queries";
import { policyText } from "@/lib/i18n/policy-text";
import { formatPhone } from "@/lib/phone";
import { getText } from "@/lib/i18n/server";

export async function CitizenSide() {
  const [user, { text, language }] = await Promise.all([getUser(), getText()]);
  const latest = user ? (await listCases({ filter: "all", limit: 8 })).items : [];
  return (
    <SideMenu
      top={
        <LinkButton href="/" size="compact" className="w-full">
          <PlusIcon aria-hidden="true" />
          {text.home.newReport}
        </LinkButton>
      }
      footer={
        user && (
          <AccountMenu
            card
            name={user.name ?? ""}
            note={user.phone ? formatPhone(user.phone) : undefined}
            links={[{ href: "/profile", label: text.nav.profile }]}
          >
            <SignOutItem />
          </AccountMenu>
        )
      }
    >
      <SideHeading>{text.cases.title}</SideHeading>
      {latest.length > 0 ? (
        <SideCases
          items={latest.map(({ id, status, category, locality, taluka }) => ({
            id,
            status,
            title: category ? policyText(category.subcategory, language) : text.cases.untitled,
            place: locality || (taluka ? policyText(taluka, language) : null),
          }))}
        />
      ) : (
        <p className="px-3 text-sm text-muted-foreground">
          {user ? text.cases.empty : text.home.signInFirst}
        </p>
      )}
    </SideMenu>
  );
}
