import type { User } from "@hackfusion/shared";
import { CircleUserRoundIcon, Settings2Icon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ChannelIcon } from "@/components/channel-icon";
import { PageFrame } from "@/components/layout/page-frame";
import { getText } from "@/lib/i18n/server";
import { formatPhone } from "@/lib/phone";
import { InstallApp } from "./install-app";
import { LanguageSwitch } from "./language-switch";
import { NameForm } from "./name-form";
import { ThemeSwitch } from "./theme-switch";

export async function ProfileFrame({ user, children, signOut }: {
  user: Pick<User, "name" | "email" | "phone" | "role">;
  children?: ReactNode;
  signOut: ReactNode;
}) {
  const { text } = await getText();
  const role = text.staff.roles[user.role];
  const contact = user.role === "CITIZEN" && user.phone ? formatPhone(user.phone) : user.email;
  return (
    <PageFrame Icon={CircleUserRoundIcon} title={text.profile.title} detail className="@container/profile">
      <div className="mx-auto grid max-w-4xl items-start gap-4 @3xl/profile:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)]">
        <section className="min-w-0 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
          <div className="flex items-start gap-3 rounded-xl bg-brand-tint/60 p-3 sm:p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-primary">
              <UserRoundIcon aria-hidden="true" className="size-6" />
            </span>
            <div className="min-w-0 wrap-anywhere">
              <h2 className="text-lg font-semibold">{user.name || role}</h2>
              {user.name && <p className="text-xs text-muted-foreground">{role}</p>}
              {contact && (
                <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
                  <ChannelIcon channel={user.role === "CITIZEN" && user.phone ? "PHONE_CALL" : "EMAIL"} className="size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{contact}</span>
                </p>
              )}
            </div>
          </div>
          <div className="mt-4"><NameForm name={user.name ?? ""} citizen={user.role === "CITIZEN"} /></div>
        </section>
        <section className="min-w-0 rounded-2xl bg-card p-4 shadow-soft @3xl/profile:col-start-2 @3xl/profile:row-span-2 @3xl/profile:row-start-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Settings2Icon className="size-5 text-primary" aria-hidden="true" />
            {text.profile.preferences}
          </h2>
          <dl className="mt-2 divide-y">
            <div className="flex flex-wrap items-center justify-between gap-x-3 py-1">
              <dt className="text-sm font-medium">{text.app.language}</dt>
              <dd><LanguageSwitch signedIn /></dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 py-1">
              <dt className="text-sm font-medium">{text.app.theme}</dt>
              <dd><ThemeSwitch labelled /></dd>
            </div>
          </dl>
          <InstallApp />
          <div className="mt-2 border-t pt-3">{signOut}</div>
        </section>
        {children && <div className="grid min-w-0 gap-4 @3xl/profile:col-start-1">{children}</div>}
      </div>
    </PageFrame>
  );
}
