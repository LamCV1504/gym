import type { NextRequest } from "next/server";
import { z } from "zod";
import { memberDb } from "@/lib/member-db.mjs";
import { sessionUser } from "@/lib/member-session";
import { sameOrigin } from "@/lib/same-origin";

const id = z.number().int().positive().safe();
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("post"), text: z.string().trim().max(2000),
    photo: z.string().max(2800000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/).or(z.literal("")) }),
  z.object({ action: z.literal("comment"), id, text: z.string().trim().min(1).max(500) }),
  z.object({ action: z.literal("like"), id, liked: z.boolean() }),
  z.object({ action: z.literal("delete"), id }),
]);

const headers = { "Cache-Control": "private, no-store" };

async function handle(req: NextRequest) {
  const user = sessionUser(req.cookies.get("accessToken")?.value);
  if (user?.role !== "member") return new Response(null, { status: 403 });
  const writing = req.method === "POST";
  if (writing && (!sameOrigin(req) || !req.headers.get("content-type")?.startsWith("application/json")))
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length")) > 3000000) return new Response(null, { status: 413 });
  const c = writing ? command.safeParse(await req.json().catch(() => null)).data : null;
  if (writing && !c) return new Response(null, { status: 400 });
  const db = memberDb();
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS feed_posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT, name TEXT, text TEXT, photo BLOB, created INTEGER
      );
      CREATE TABLE IF NOT EXISTS feed_likes (
        post INTEGER REFERENCES feed_posts(id) ON DELETE CASCADE, member TEXT, PRIMARY KEY(post,member)
      );
      CREATE TABLE IF NOT EXISTS feed_comments (
        id INTEGER PRIMARY KEY, post INTEGER REFERENCES feed_posts(id) ON DELETE CASCADE, name TEXT, text TEXT
      );
      CREATE INDEX IF NOT EXISTS feed_comments_post ON feed_comments(post);
    `);
    if (c) {
      if (c.action === "post") {
        if (!c.text && !c.photo) return new Response(null, { status: 400 });
        const photo = c.photo ? Buffer.from(c.photo.split(",")[1], "base64") : null;
        db.prepare("INSERT INTO feed_posts(author,name,text,photo,created) VALUES(?,?,?,?,?)")
          .run(user.id, user.name, c.text, photo, Date.now());
      } else {
        if (!db.prepare("SELECT 1 FROM feed_posts WHERE id=?").get(c.id)) return new Response(null,{status:404});
        if (c.action === "delete") {
          if (!db.prepare("DELETE FROM feed_posts WHERE id=? AND author=?").run(c.id,user.id).changes)
            return new Response(null,{status:403});
        } else if (c.action === "comment") {
          db.prepare("INSERT INTO feed_comments(post,name,text) VALUES(?,?,?)").run(c.id,user.name,c.text);
        } else {
          db.prepare(c.liked ? "INSERT OR IGNORE INTO feed_likes VALUES(?,?)"
            : "DELETE FROM feed_likes WHERE post=? AND member=?").run(c.id,user.id);
        }
      }
      return new Response(null,{status:204});
    }
    const params = req.nextUrl.searchParams;
    if (params.has("myPhotos")) {
      const ids = db.prepare("SELECT id FROM feed_posts WHERE author=? AND photo IS NOT NULL ORDER BY id DESC")
        .pluck().all(user.id);
      return Response.json(ids,{headers});
    }
    if (params.has("photo")) {
      const row = db.prepare("SELECT photo FROM feed_posts WHERE id=?").get(params.get("photo")) as {photo: Buffer}|undefined;
      return row?.photo ? new Response(new Uint8Array(row.photo),{headers:{...headers,"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff"}})
        : new Response(null,{status:404});
    }
    const limit = Math.min(200, Math.max(1, Math.floor(Number(params.get("limit")) || 20)));
    const posts = db.prepare(`SELECT id,name,text,created,author=@uid AS mine,photo IS NOT NULL AS photo,
      (SELECT count(*) FROM feed_likes WHERE post=p.id) AS likes,
      EXISTS(SELECT 1 FROM feed_likes WHERE post=p.id AND member=@uid) AS liked
      FROM feed_posts p WHERE (@mine=0 OR author=@uid) AND (@target IS NULL OR id=@target)
      ORDER BY id DESC LIMIT @limit`).all({uid:user.id,mine:Number(params.has("mine")),target:params.get("post"),limit}) as {id:number}[];
    const comments = db.prepare("SELECT id,name,text FROM feed_comments WHERE post=? ORDER BY id");
    return Response.json(posts.map(p => ({...p,comments:comments.all(p.id)})),{headers});
  } finally { db.close(); }
}
export { handle as GET, handle as POST };
