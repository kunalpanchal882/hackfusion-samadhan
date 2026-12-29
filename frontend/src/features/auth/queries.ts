import type { StaffRole, User } from "@hackfusion/shared";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readOrNull } from "@/lib/api/server";
import { homePath } from "./home-path";

/** The signed-in person, or null for a guest. */
export const getUser = cache(() => readOrNull<User>("/auth/me"));

/** A citizen or a guest. Staff have their own screens and are sent there. */
export async function getVisitor(): Promise<User | null> {
  const user = await getUser();
  if (user && user.role !== "CITIZEN") redirect(homePath[user.role]);
  return user;
}

/** For pages that need a citizen's account. Comes back to `path` after sign-in. */
export async function requireCitizen(path: string): Promise<User> {
  const user = await getVisitor();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  return user;
}

export type StaffUser = User & { role: StaffRole };

const isStaff = (user: User): user is StaffUser => user.role !== "CITIZEN";

/** For staff pages. The API checks every request again, so this only picks the right screen. */
export async function requireStaff(
  path: string,
  roles: readonly StaffRole[],
): Promise<StaffUser> {
  const user = await getUser();
  if (!user) redirect(`/staff/sign-in?next=${encodeURIComponent(path)}`);
  if (!isStaff(user) || !roles.includes(user.role)) redirect(homePath[user.role]);
  return user;
}

export const CASE_ROLES = ["OFFICER", "SUPERVISOR", "SENIOR_OFFICER"] as const;
export const REPORT_ROLES = ["SUPERVISOR", "SENIOR_OFFICER", "ADMIN"] as const;
export const STAFF_ROLES = [...CASE_ROLES, "ADMIN"] as const;
