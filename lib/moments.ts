import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { z } from "zod";

type DB = Database.Database;
const day = 86400000;
const privacy = z.enum(["private","public","followers"]);
const id = z.string().min(1).max(100);
const command = z.discriminatedUnion("action", [
  z.object({action:z.literal("post"), caption:z.string().trim().max(160), privacy,
    kind:z.enum(["Moment","Workout","PR","Streak","Check-in"]),
    photo:z.string().max(2800000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/).or(z.literal(""))}),
  z.object({action:z.literal("seen"), ids:z.array(id).max(500)}),
  z.object({action:z.literal("privacy"), id, privacy}),
  z.object({action:z.literal("reply"), id, text:z.string().trim().min(1).max(300)}),
  z.object({action:z.literal("react"), id, reaction:z.enum(["🔥","💪","❤️","👏",""])}),
  z.object({action:z.enum(["delete","report","block","unblock","follow","unfollow"]), id}),
]);

export function initMoments(db:DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS moments(id TEXT PRIMARY KEY,author TEXT,name TEXT,created INTEGER,
      kind TEXT,caption TEXT,privacy TEXT,photo BLOB);
    CREATE INDEX IF NOT EXISTS moment_date ON moments(created);
    CREATE TABLE IF NOT EXISTS moment_links(person TEXT,target TEXT,kind TEXT,PRIMARY KEY(person,target,kind));
    CREATE TABLE IF NOT EXISTS moment_actions(story TEXT REFERENCES moments(id) ON DELETE CASCADE,
      person TEXT,name TEXT,kind TEXT,value TEXT,PRIMARY KEY(story,person,kind));
    CREATE TABLE IF NOT EXISTS moment_revision(id INTEGER PRIMARY KEY,version INTEGER);
    INSERT OR IGNORE INTO moment_revision VALUES(1,0);
  `);
}

const visible = `created>@since AND (author=@me OR (
  (privacy='public' OR (privacy='followers' AND EXISTS(
    SELECT 1 FROM moment_links WHERE person=@me AND target=author AND kind='follow')))
  AND NOT EXISTS(SELECT 1 FROM moment_links WHERE kind='block' AND
    ((person=@me AND target=author) OR (target=@me AND person=author)))))`;

export function feed(db:DB, me:string, now=Date.now()) {
  const rows = db.prepare(`SELECT id,author,name,created,kind,caption,privacy,photo IS NOT NULL AS image
    FROM moments WHERE ${visible} ORDER BY created DESC LIMIT 500`).all({me,since:now-day}) as
    {id:string;author:string;image:number}[];
  const links = db.prepare("SELECT target,kind FROM moment_links WHERE person=?").all(me) as {target:string;kind:string}[];
  const actions = db.prepare("SELECT person,name,kind,value FROM moment_actions WHERE story=? AND (person=? OR ?)");
  const stories = rows.map(row => {
    const own = row.author===me;
    const all = actions.all(row.id,me,+own) as {person:string;name:string;kind:string;value:string}[];
    const mine = all.filter(a=>a.person===me);
    return {...row, avatar:"/avatar1.jpg",photo:row.image ? "/api/moments?photo="+row.id : "/gym1.jpg",
      seen:own || mine.some(a=>a.kind==="seen"), reported:mine.some(a=>a.kind==="report"),
      following:links.some(l=>l.kind==="follow" && l.target===row.author),
      reaction:mine.find(a=>a.kind==="react")?.value,
      views:all.filter(a=>a.kind==="seen").length,
      reactions:all.filter(a=>a.kind==="react" && a.value).map(a=>a.name+" "+a.value),
      replies:all.filter(a=>a.kind.startsWith("reply:")).map(a=>a.name+": "+a.value)};
  });
  return {stories,blocked:links.filter(l=>l.kind==="block").map(l=>l.target)};
}

export function momentPhoto(db:DB,me:string,id:string) {
  return (db.prepare(`SELECT photo FROM moments WHERE id=@id AND ${visible}`)
    .get({id,me,since:Date.now()-day}) as {photo:Buffer}|undefined)?.photo;
}

export function expireMoments(db:DB, now=Date.now()) {
  if (db.prepare("DELETE FROM moments WHERE created<=?").run(now-day).changes)
    db.exec("UPDATE moment_revision SET version=version+1");
}

export function changeMoment(db:DB,user:{id:string;name:string},body:unknown) {
  const parsed = command.safeParse(body);
  if (!parsed.success) return null;
  const c = parsed.data;
  const me=user.id;
  return db.transaction(() => {
    const now=Date.now();
    const get = db.prepare(`SELECT author FROM moments WHERE id=@id AND ${visible}`);
    const find = (id:string) => get.get({id,me,since:now-day}) as {author:string}|undefined;
    const act = db.prepare("INSERT OR REPLACE INTO moment_actions VALUES(?,?,?,?,?)");
    let result = "";
    if (c.action==="post") {
      if (!c.caption && !c.photo) return null;
      result=randomUUID();
      db.prepare("INSERT INTO moments VALUES(?,?,?,?,?,?,?,?)").run(result,me,user.name,now,c.kind,c.caption,c.privacy,
        c.photo ? Buffer.from(c.photo.split(",")[1],"base64") : null);
    } else if (c.action==="seen") {
      for (const id of c.ids) {
        const story=find(id);
        if (story && story.author!==me) act.run(id,me,user.name,"seen","");
      }
    } else if (c.action==="unblock" || c.action==="unfollow") {
      db.prepare("DELETE FROM moment_links WHERE person=? AND target=? AND kind=?").run(me,c.id,c.action.slice(2));
    } else {
      const story=find(c.id);
      if (!story) return null;
      if (c.action==="delete" || c.action==="privacy") {
        if (story.author!==me) return null;
        if (c.action==="delete") db.prepare("DELETE FROM moments WHERE id=?").run(c.id);
        else if (c.action==="privacy") db.prepare("UPDATE moments SET privacy=? WHERE id=?").run(c.privacy,c.id);
      } else {
        if (story.author===me) return null;
        if (c.action==="follow" || c.action==="block") {
          if (c.action==="block") db.prepare("DELETE FROM moment_links WHERE kind='follow' AND ((person=? AND target=?) OR (target=? AND person=?))").run(me,story.author,me,story.author);
          db.prepare("INSERT OR IGNORE INTO moment_links VALUES(?,?,?)").run(me,story.author,c.action);
        } else if (c.action==="reply") act.run(c.id,me,user.name,"reply:"+randomUUID(),c.text);
        else if (c.action==="react") act.run(c.id,me,user.name,"react",c.reaction);
        else act.run(c.id,me,user.name,"report","");
      }
    }
    db.exec("UPDATE moment_revision SET version=version+1");
    return {id:result};
  }).immediate();
}
