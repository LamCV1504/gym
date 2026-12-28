import type { NextRequest } from "next/server";
import { memberDb } from "@/lib/member-db.mjs";
import { sessionUser } from "@/lib/member-session";
import { sameOrigin } from "@/lib/same-origin";
import { changeMoment, feed, initMoments, momentPhoto } from "@/lib/moments";

export const runtime = "nodejs";
const headers = { "Cache-Control":"private, no-store" };

async function handle(req:NextRequest) {
  const user=sessionUser(req.cookies.get("accessToken")?.value);
  if (user?.role!=="member") return new Response(null,{status:403});
  let body:unknown;
  if (req.method==="POST") {
    if (!sameOrigin(req) || !req.headers.get("content-type")?.startsWith("application/json")) return new Response(null,{status:403});
    if (Number(req.headers.get("content-length"))>3000000) return new Response(null,{status:413});
    body=await req.json().catch(()=>null);
  }
  const db=memberDb();
  try {
    initMoments(db);
    if (req.method==="POST") {
      const result=changeMoment(db,user,body);
      return Response.json(result,{headers,status:result ? 200 : 400});
    }
    const id=req.nextUrl.searchParams.get("photo");
    if (!id) return Response.json(feed(db,user.id),{headers});
    const photo=momentPhoto(db,user.id,id);
    return photo ? new Response(new Uint8Array(photo),{headers:{...headers,"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff"}})
      : new Response(null,{status:404});
  } finally { db.close(); }
}
export { handle as GET, handle as POST };
