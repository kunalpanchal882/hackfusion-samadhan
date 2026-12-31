import { BellIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignInFirst } from "@/components/sign-in-first";
import { getVisitor } from "@/features/auth/queries";
import { recentCases } from "@/features/cases/queries";
import { UpdateList } from "@/features/notifications/components/update-list";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Updates" };

export default function UpdatesPage(props: PageProps<"/updates">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Updates {...props} />
    </Suspense>
  );
}

async function Updates({ searchParams }: PageProps<"/updates">) {
  if (!(await getVisitor())) return <SignInFirst page="updates" />;
  const [{ cursor }, { text }, { items }] = await Promise.all([searchParams, getText(), recentCases()]);
  return (
    <PageFrame Icon={BellIcon} title={text.updates.title}>
      <UpdateList
        path="/updates"
        places={new Map(items.map(({ id, locality }) => [id, locality]))}
        casePath="/complaints"
        fallback="/complaints"
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
