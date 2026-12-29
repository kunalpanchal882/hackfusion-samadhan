import { cookies, headers } from "next/headers";
import { RequestError } from "./request-error";

const API_URL = process.env.API_URL ?? "http://localhost:3001";

/** Reads from the API in a Server Component, as the person who made the request. */
export async function read<T>(path: string): Promise<T> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const forwardedFor = headerStore.get("x-forwarded-for");
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    cache: "no-store",
    headers: {
      Cookie: cookieStore.toString(),
      // The API limits requests per visitor, not per web server.
      ...(forwardedFor && { "X-Forwarded-For": forwardedFor }),
    },
  });
  if (!response.ok) throw await RequestError.from(response);
  return (await response.json()) as T;
}

/** Like `read`, with null for a missing record or a visitor who may not see it. */
export async function readOrNull<T>(path: string): Promise<T | null> {
  try {
    return await read<T>(path);
  } catch (error) {
    if (error instanceof RequestError && [401, 404].includes(error.status)) {
      return null;
    }
    throw error;
  }
}
