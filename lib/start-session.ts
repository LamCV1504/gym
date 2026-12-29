import {randomBytes} from "node:crypto";
import type {NextRequest, NextResponse} from "next/server";
import type {memberDb} from "./member-db.mjs";
import {hashToken} from "./member-session";
import type {User} from "@/stores/auth-store";

export function startSession(db: ReturnType<typeof memberDb>, req: NextRequest, res: NextResponse, user: User, remember: boolean) {
  const token = randomBytes(32).toString("hex");
  const ttl = remember ? 2592000 : 86400;
  db.prepare("DELETE FROM sessions WHERE expires<=? OR hash=?").run(Date.now(), hashToken(req.cookies.get("accessToken")?.value ?? ""));
  db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(hashToken(token), JSON.stringify(user), Date.now()+ttl*1000);
  res.cookies.set("accessToken", token, {path:"/", httpOnly:true, sameSite:"lax", secure:process.env.NODE_ENV==="production" || req.nextUrl.protocol==="https:", maxAge:remember ? ttl : undefined});
  res.cookies.delete("role");
  return res;
}
