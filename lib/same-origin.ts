import type { NextRequest } from "next/server";

export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (req.headers.get("sec-fetch-site") === "same-origin") return true;

  // On HTTP LAN addresses browsers omit Fetch Metadata, and Next dev
  // can construct nextUrl with localhost instead of the requested host.
  const host = req.headers.get("host");
  if (process.env.NODE_ENV === "development" && host) {
    return origin === `${req.nextUrl.protocol}//${host}`;
  }
  return origin === req.nextUrl.origin;
}
