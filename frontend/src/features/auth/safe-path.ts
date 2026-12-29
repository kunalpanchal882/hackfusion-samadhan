/** A path on this site to return to after sign-in. Anything else goes home. */
export function safePath(next: string | string[] | undefined): string {
  if (typeof next !== "string") return "/";
  const base = "http://samadhan.invalid";
  const url = URL.parse(next, base);
  return url?.origin === base ? url.pathname + url.search : "/";
}
