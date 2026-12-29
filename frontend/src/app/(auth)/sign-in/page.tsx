import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { StaffSignInLink } from "@/features/auth/components/staff-sign-in-link";
import { safePath } from "@/features/auth/safe-path";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      {searchParams.then(({ next }) => (
        <>
          <SignInForm next={safePath(next)} />
          <StaffSignInLink />
        </>
      ))}
    </Suspense>
  );
}
