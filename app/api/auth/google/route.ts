import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { locales } from "@/i18n/types";
import { memberDb } from "@/lib/member-db.mjs";
import { accountRole, hashToken } from "@/lib/member-session";
import { startSession } from "@/lib/start-session";

const profileSchema = z.object({
  sub: z.string().min(1).max(255),
  email: z.string().email().max(254),
  email_verified: z.literal(true),
  name: z.string().optional(),
});

function redirect(url: URL) {
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const client_id = process.env.GOOGLE_CLIENT_ID;
  const client_secret = process.env.GOOGLE_CLIENT_SECRET;
  const callback = new URL(process.env.GOOGLE_REDIRECT_URI || "/api/auth/google", req.nextUrl);
  const starting = params.get("start") === "1";
  const [state, verifier, lang, remember] = (req.cookies.get("google_login")?.value ?? "").split(".");
  const locale = locales.find(l => l === (starting ? params.get("locale") : lang)) ?? "vi";
  const cookie = { path: callback.pathname, httpOnly: true, sameSite: "lax" as const, secure: callback.protocol === "https:" };
  function finish(path: string) {
    const res = redirect(new URL("/" + locale + path, callback));
    res.cookies.set("google_login", "", {...cookie, maxAge: 0});
    return res;
  }
  if (!client_id || !client_secret) return finish("/login?google=unavailable");
  if (starting) {
    const nonce = randomBytes(32).toString("base64url");
    const key = randomBytes(32).toString("base64url");
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id, redirect_uri: callback.href, response_type: "code", scope: "openid email profile",
      prompt: "select_account consent", state: nonce, hl: locale,
      code_challenge: createHash("sha256").update(key).digest("base64url"), code_challenge_method: "S256",
    }).toString();
    const res = redirect(url);
    res.cookies.set("google_login", [nonce, key, locale, params.get("remember") === "1" ? "1" : "0"].join("."), {...cookie, maxAge: 600});
    return res;
  }
  const code = params.get("code");
  if (!state || !verifier || state !== params.get("state")) return finish("/login?google=failed");
  if (params.get("error") === "access_denied") return finish("/login");
  if (!code) return finish("/login?google=failed");
  try {
    const token = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({client_id, client_secret, code, code_verifier: verifier,
        redirect_uri: callback.href, grant_type: "authorization_code"}),
    });
    if (!token.ok) return finish("/login?google=failed");
    const {access_token} = z.object({access_token:z.string().min(1)}).parse(await token.json());
    const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: {Authorization: "Bearer " + access_token}, cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!info.ok) return finish("/login?google=failed");
    const profile = profileSchema.parse(await info.json());
    // Bind only to Google's stable subject, never to an editable profile email.
    const id = "member-google-" + hashToken(profile.sub);
    const db = memberDb();
    try {
      return db.transaction(() => {
        // Phone is unique and required in the legacy schema. Reserve a non-phone key.
        const result = db.prepare("INSERT INTO members (id,phone,name,salt,digest,registeredAt) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
          .run(id, "google:"+hashToken(profile.sub), (profile.name?.trim() || profile.email.split("@")[0]).slice(0,100),
            randomBytes(16).toString("hex"), randomBytes(64).toString("hex"), new Date().toISOString());
        if (result.changes) db.prepare("INSERT INTO preferences(member,details) VALUES (?,?)").run(id,JSON.stringify({email:profile.email}));
        const row = db.prepare("SELECT name,registeredAt FROM members WHERE id=?").get(id) as {name:string;registeredAt:string};
        return startSession(db, req, finish("/home"), {...row,id,phone:"",avatar:"/avatar.png",role:accountRole(id)}, remember==="1");
      })();
    } finally { db.close(); }
  } catch {
    return finish("/login?google=failed");
  }
}
