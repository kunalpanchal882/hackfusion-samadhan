import type { User } from "@hackfusion/shared";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readOrNull } from "@/lib/api/server";

/** The signed-in person, or null for a guest. */
export const getUser = cache(() => readOrNull<User>("/auth/me"));

/** For pages that need an account. Comes back to `path` after sign-in. */
export async function requireUser(path: string): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  return user;
}
