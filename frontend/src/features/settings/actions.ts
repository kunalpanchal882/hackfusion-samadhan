import type { UpdateProfileInput, User } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const updateProfile = (changes: UpdateProfileInput) =>
  request<User>("/me", { method: "PATCH", body: changes });
