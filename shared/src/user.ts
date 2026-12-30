import { z } from "zod";
import {
  emailSchema,
  staffRoleSchema,
  userRoleSchema,
  type Language,
  type UserRole,
} from "./auth.js";

export interface User {
  id: string;
  /** Null for citizens, who sign in by phone. */
  email: string | null;
  /** Null for staff without a phone on record. */
  phone: string | null;
  name: string | null;
  role: UserRole;
  language: Language;
  departmentId: string | null;
  disabled: boolean;
  /** ISO 8601 string, as sent over JSON. */
  createdAt: string;
}

const staffFields = z.object({
  name: z.string().trim().min(1).max(100),
  role: staffRoleSchema,
  /** Required for officers and supervisors. Null for senior officers and admins, who have none. */
  departmentId: z.string().min(1).nullable(),
});

export const createStaffSchema = staffFields.extend({ email: emailSchema });
export type CreateStaffInput = z.input<typeof createStaffSchema>;

export const updateStaffSchema = staffFields.extend({ disabled: z.boolean() }).partial();
export type UpdateStaffInput = z.input<typeof updateStaffSchema>;

export const listUsersSchema = z.object({
  role: userRoleSchema.optional(),
  departmentId: z.string().optional(),
  /** Part of a name or an email address. */
  search: z.string().trim().max(80).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListUsersQuery = z.infer<typeof listUsersSchema>;

export interface CreateStaffResponse {
  user: User;
  /** False when the account exists but the set-password email failed. */
  inviteSent: boolean;
}
