import { z } from "zod";

export const languageSchema = z.enum(["EN", "HI", "MR"]);
export type Language = z.infer<typeof languageSchema>;

export const userRoleSchema = z.enum(["CITIZEN", "OFFICER", "SUPERVISOR", "SENIOR_OFFICER", "ADMIN"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const staffRoleSchema = userRoleSchema.exclude(["CITIZEN"]);
export type StaffRole = z.infer<typeof staffRoleSchema>;

/** Accepts E.164, or a bare 10-digit Indian mobile number. Outputs E.164. */
export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .transform((value) => (/^[6-9]\d{9}$/.test(value) ? `+91${value}` : value))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a valid mobile number"));

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const passwordSchema = z.string().min(12, "Use at least 12 characters").max(128);

export const otpRequestSchema = z.object({
  phone: phoneSchema,
  language: languageSchema.default("EN"),
});
export type OtpRequestInput = z.input<typeof otpRequestSchema>;

export const otpVerifySchema = z.object({
  challengeId: z.string().min(1).max(64),
  phone: phoneSchema,
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
  language: languageSchema.default("EN"),
});
export type OtpVerifyInput = z.input<typeof otpVerifySchema>;

export const staffLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type StaffLoginInput = z.input<typeof staffLoginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(128),
  password: passwordSchema,
});
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

export const updateProfileSchema = z
  .object({ name: z.string().trim().min(1).max(100), language: languageSchema })
  .partial();
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;

export interface OtpChallengeResponse {
  challengeId: string;
  /** ISO 8601. */
  expiresAt: string;
}
