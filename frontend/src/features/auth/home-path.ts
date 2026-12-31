import type { UserRole } from "@hackfusion/shared";
import type { Route } from "next";

/** Where a person starts after signing in. */
export const homePath: Record<UserRole, Route> = {
  CITIZEN: "/",
  OFFICER: "/work",
  SUPERVISOR: "/work",
  SENIOR_OFFICER: "/work",
  ADMIN: "/work/cases",
};
