import type { ApiError, CreateUserInput, User } from "@hackfusion/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiError | null;
    const message = body?.message ?? response.statusText;
    throw new Error(Array.isArray(message) ? message.join(", ") : message);
  }

  return (await response.json()) as T;
}

export const api = {
  getUsers: () => request<User[]>("/users"),
  createUser: (input: CreateUserInput) =>
    request<User>("/users", { method: "POST", body: JSON.stringify(input) }),
};
