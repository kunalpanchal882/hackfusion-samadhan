import { RequestError } from "./request-error";

export const API_BASE = "/api/v1";

interface Options {
  method?: "POST" | "PATCH" | "PUT" | "DELETE";
  /** Sent as JSON, unless it is a form with files. */
  body?: unknown;
}

/** Calls the API from the browser. Next.js forwards the request to NestJS. */
export async function request<T>(
  path: string,
  { method, body }: Options = {},
): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers:
      body === undefined || isForm
        ? undefined
        : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  }).catch(() => {
    throw new RequestError(0, "Could not reach the server");
  });
  if (!response.ok) throw await RequestError.from(response);

  // Some endpoints, such as logout, reply without a body.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
