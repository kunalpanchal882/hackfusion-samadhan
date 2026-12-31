import { LogInIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { PageFrame } from "@/components/layout/page-frame";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";

/** For guests on a page of an account. The menu stays, and the reason is told. */
export async function SignInFirst({ page }: { page: "complaints" | "updates" | "profile" }) {
  const { text } = await getText();
  return (
    <PageFrame title={text.nav[page]}>
      <EmptyPanel illustration="privacy" Icon={LogInIcon} title={text.signIn.first} text={text.signIn.why[page]}>
        <LinkButton href={{ pathname: "/sign-in", query: { next: `/${page}` } }}>
          {text.nav.signIn}
        </LinkButton>
      </EmptyPanel>
    </PageFrame>
  );
}
