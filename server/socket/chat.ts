import { Server } from "socket.io";
import { memberDb } from "../../lib/member-db.mjs";
import { sessionUser } from "../../lib/member-session";
import { chats } from "../../modules/chat/chat-data";
import { demoChats, seedDemo } from "./demo";

export function createChatServer(origin: string, demo = false) {
  const db = memberDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_people(id TEXT PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS chat_messages(
      id INTEGER PRIMARY KEY, room TEXT NOT NULL, sender TEXT NOT NULL,
      text TEXT NOT NULL, time INTEGER NOT NULL, nonce TEXT NOT NULL, UNIQUE(sender,nonce)
    );
    CREATE INDEX IF NOT EXISTS chat_history ON chat_messages(room,id);
    CREATE TABLE IF NOT EXISTS chat_reads(person TEXT, room TEXT, last INTEGER, PRIMARY KEY(person,room));
    CREATE TABLE IF NOT EXISTS chat_pins(person TEXT, room TEXT, PRIMARY KEY(person,room));
  `);
  const io = new Server({
    cors: { origin, credentials: true },
    allowRequest: (req, done) => done(null, req.headers.origin === origin),
    maxHttpBufferSize: 32768,
  });
  const groups = chats.filter(c => c.type === "class");
  const people = db.prepare("SELECT id,name FROM chat_people WHERE id<>? AND id NOT LIKE 'demo:%'");
  const history = db.prepare(`SELECT m.id,m.sender,p.name,m.text,m.time FROM chat_messages m
    JOIN chat_people p ON p.id=m.sender WHERE room=? AND m.id<? ORDER BY m.id DESC LIMIT 50`);
  const summary = db.prepare(`SELECT
    EXISTS(SELECT 1 FROM chat_pins WHERE person=@person AND room=@room) pinned,
    (SELECT count(*) FROM chat_messages WHERE room=@room AND sender=@person) frequency,
    (SELECT max(id) FROM chat_messages WHERE room=@room AND sender=@person) recent,
    (SELECT max(id) FROM chat_messages WHERE room=@room) latest,
    (SELECT text FROM chat_messages WHERE room=@room ORDER BY id DESC LIMIT 1) preview,
    (SELECT count(*) FROM chat_messages WHERE room=@room AND sender<>@person AND id >
      coalesce((SELECT last FROM chat_reads WHERE person=@person AND room=@room),0)) unread`);
  const insert = db.prepare("INSERT INTO chat_messages(room,sender,text,time,nonce) VALUES(?,?,?,?,?) ON CONFLICT(sender,nonce) DO NOTHING");
  const read = db.prepare(`INSERT INTO chat_reads VALUES(?,?,?)
    ON CONFLICT(person,room) DO UPDATE SET last=max(last,excluded.last)`);
  io.use((socket, next) => {
    const token = socket.handshake.headers.cookie?.match(/(?:^|;\s*)accessToken=([^;]+)/)?.[1];
    const user = sessionUser(token);
    if (!user) return next(new Error("Unauthorized"));
    socket.data = { token, user };
    next();
  });
  io.on("connection", socket => {
    const { id, name } = socket.data.user;
    db.prepare("INSERT INTO chat_people VALUES(?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name").run(id,name);
    socket.join("user:" + id);
    if (demo) seedDemo(db,id);
    // Yoga and HIIT are shared demo groups for all signed-in users.
    function resolve(target: unknown) {
      if (typeof target !== "string") return;
      if (demo && demoChats.some(c => c.id === target)) {
        return { room: JSON.stringify(["demo", id, target]), peer: id };
      }
      if (groups.some(g => g.id === target)) return { room: target, peer: null };
      if (!target.startsWith("dm:")) return;
      const peer = target.slice(3);
      if (peer.startsWith("demo:") || peer === id || !db.prepare("SELECT 1 FROM chat_people WHERE id=?").get(peer)) return;
      return { room: JSON.stringify([id, peer].sort()), peer };
    }
    socket.use((_, next) => {
      if (sessionUser(socket.data.token)?.id !== id) return void socket.disconnect(true);
      next();
    });
    socket.on("chat:list", ack => {
      if (typeof ack !== "function") return;
      const contacts = people.all(id) as { id: string; name: string }[];
      const items = [...(demo ? demoChats : []), ...groups, ...contacts.map(p => ({
        id: "dm:" + p.id, name: p.name, type: "direct",
        online: io.sockets.adapter.rooms.has("user:" + p.id),
      }))];
      ack(items.map(item => ({ ...item, ...summary.get({ room: resolve(item.id)!.room, person: id }) as object })));
    });
    socket.on("chat:pin", data => {
      const target = resolve(data?.id);
      if (!target || typeof data.pinned !== "boolean") return;
      db.prepare(data.pinned ? "INSERT OR IGNORE INTO chat_pins VALUES(?,?)"
        : "DELETE FROM chat_pins WHERE person=? AND room=?").run(id,target.room);
      io.to("user:" + id).emit("chat:refresh");
    });
    socket.on("chat:history", (data, ack) => {
      if (typeof ack !== "function") return;
      const target = resolve(data?.id);
      if (!target) return ack(null);
      const before = Number.isSafeInteger(data.before) ? data.before : Number.MAX_SAFE_INTEGER;
      ack(history.all(target.room, before).reverse());
    });
    socket.on("chat:read", data => {
      const target = resolve(data?.id);
      if (!target || !Number.isSafeInteger(data.last) ||
          !db.prepare("SELECT 1 FROM chat_messages WHERE room=? AND id=?").get(target.room,data.last)) return;
      read.run(id,target.room,data.last);
      io.to("user:" + id).emit("chat:refresh");
    });
    socket.on("message:send", (data, ack) => {
      if (typeof ack !== "function") return;
      const target = resolve(data?.id);
      const text = typeof data?.text === "string" && data.text.trim();
      if (!target || !text || text.length > 4000 || typeof data.nonce !== "string" ||
          !data.nonce.length || data.nonce.length > 80) return ack(false);
      try {
        const result = insert.run(target.room,id,text,Date.now(),data.nonce);
        if (result.changes) {
          const audience = target.peer ? io.to(["user:" + id, "user:" + target.peer]) : io;
          audience.emit("message:new");
        }
        ack(true);
      } catch { ack(false); }
    });
    io.emit("chat:refresh");
    socket.on("disconnect", () => io.emit("chat:refresh"));
  });
  return { io, db };
}
