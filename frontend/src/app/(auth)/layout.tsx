import { SiteHeader } from "@/components/layout/site-header";
import { LanguageSwitch } from "@/features/settings/components/language-switch";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader>
        <LanguageSwitch signedIn={false} />
      </SiteHeader>
      <main className="mx-auto w-full max-w-md px-4 py-10 md:py-20">{children}</main>
    </div>
  );
}
