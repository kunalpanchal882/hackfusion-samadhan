import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffSignInForm } from "@/features/auth/components/staff-sign-in-form";
import { safePath } from "@/features/auth/safe-path";

export const metadata: Metadata = { title: "Staff sign in" };

export default function StaffSignInPage({ searchParams }: PageProps<"/staff/sign-in">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      {searchParams.then(({ next }) => (
        <StaffSignInForm next={safePath(next)} />
      ))}
    </Suspense>
  );
}
