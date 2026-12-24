import type { NextRequest } from "next/server";
import { sessionUser } from "@/lib/member-session";
import { sameOrigin } from "@/lib/same-origin";
import { coaching, PlanError } from "@/lib/coaching-store";

export const runtime = "nodejs";
async function handle(req: NextRequest) {
  const user = sessionUser(req.cookies.get("accessToken")?.value);
  if (!user) return new Response(null, { status: 401 });
  let body: unknown;
  if (req.method === "POST") {
    if (!sameOrigin(req) || !req.headers.get("content-type")?.startsWith("application/json"))
      return new Response(null, { status: 403 });
    const text = await req.text();
    if (Buffer.byteLength(text) > 5_242_880) return new Response(null, { status: 413 });
    try {
      body = JSON.parse(text);
    } catch {
      return new Response(null, { status: 400 });
    }
  }
  try {
    return Response.json(coaching(user, body), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof PlanError) return Response.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
export const GET = handle;
export const POST = handle;
