import { AppShell } from "@/components/layout/app-shell";
import { PageFrame } from "@/components/layout/page-frame";
import { SiteHeader } from "@/components/layout/site-header";
import { LanguageSwitch } from "@/features/settings/components/language-switch";
import { ThemeSwitch } from "@/features/settings/components/theme-switch";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      header={
        <SiteHeader>
          <LanguageSwitch signedIn={false} />
          <ThemeSwitch />
        </SiteHeader>
      }
    >
      <PageFrame className="mx-auto w-full max-w-md py-6 md:py-14">{children}</PageFrame>
    </AppShell>
  );
}
