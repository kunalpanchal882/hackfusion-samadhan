import type { ApiError, User } from "@hackfusion/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    // Sends the session cookie to the backend's origin.
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiError | null;
    const message = body?.message ?? response.statusText;
    throw new Error(Array.isArray(message) ? message.join(", ") : message);
  }

  // Some endpoints, such as logout, reply without a body.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  me: () => request<User>("/auth/me"),
};
