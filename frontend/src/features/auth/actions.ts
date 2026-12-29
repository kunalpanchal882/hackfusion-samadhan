import type {
  Language,
  OtpChallengeResponse,
  OtpVerifyInput,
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
