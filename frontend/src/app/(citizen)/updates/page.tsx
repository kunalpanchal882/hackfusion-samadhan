import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireCitizen } from "@/features/auth/queries";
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
  await requireCitizen("/updates");
  const [{ cursor }, { text }] = await Promise.all([searchParams, getText()]);
  return (
    <PageFrame title={text.updates.title} narrow>
      <UpdateList
        path="/updates"
        casePath="/complaints"
        fallback="/complaints"
        cursor={typeof cursor === "string" ? cursor : undefined}
      />
    </PageFrame>
  );
}
