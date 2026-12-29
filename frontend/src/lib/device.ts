import { headers } from "next/headers";

/** Phones never show a case beside a list, so the server can skip loading it. */
export async function isPhone(): Promise<boolean> {
  return /Mobi/i.test((await headers()).get("user-agent") ?? "");
}
