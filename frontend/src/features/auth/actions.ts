import type {
  Language,
  OtpChallengeResponse,
  OtpVerifyInput,
  ResetPasswordInput,
  StaffLoginInput,
  User,
} from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const requestCode = (phone: string, language: Language) =>
  request<OtpChallengeResponse>("/auth/otp/request", {
    method: "POST",
    body: { phone, language },
  });

export const verifyCode = (input: OtpVerifyInput) =>
  request<User>("/auth/otp/verify", { method: "POST", body: input });

export const signOut = () => request<void>("/auth/logout", { method: "POST" });

export const staffSignIn = (input: StaffLoginInput) =>
  request<User>("/auth/staff/login", { method: "POST", body: input });

export const requestPasswordLink = (email: string) =>
  request<void>("/auth/password/forgot", { method: "POST", body: { email } });

export const setPassword = (input: ResetPasswordInput) =>
  request<void>("/auth/password/reset", { method: "POST", body: input });
