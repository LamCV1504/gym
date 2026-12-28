import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createServer } from "node:http";
import { io } from "socket.io-client";
import { hashToken } from "../../lib/member-session";
import { createChatServer } from "./chat";
import { watchMoments } from "./moments";
import { changeMoment } from "../../lib/moments";
import { seedDemo } from "./demo";

test("private delivery, shared groups, read state and replay", { timeout: 15000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), "gym-chat-"));
  process.env.WORKOUT_DB_DIR = dir;
  const origin = "http://localhost:3000";
  const server = createServer();
  const chat = createChatServer(origin, true);
  chat.io.attach(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const url = "http://127.0.0.1:" + address.port;
  function connect(id: string) {
    const token = randomBytes(32).toString("hex");
    if (id) chat.db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(hashToken(token),
      JSON.stringify({ id, name: id, role: "member" }), Date.now()+60000);
    return io(url, { extraHeaders: { Origin: origin, Cookie: "accessToken=" + token }, reconnection: false });
  }
  const clients = ["member-a","member-b","member-c",""].map(connect);
  t.after(async () => {
    clients.forEach(c => c.disconnect());
    await chat.io.close();
    chat.db.close();
    rmSync(dir, { recursive: true });
  });
  await Promise.all(clients.map((c,i) => new Promise<void>(resolve => {
    c.once(i === 3 ? "connect_error" : "connect", () => resolve());
  })));
  const [a,b,c] = clients;
  const timer = watchMoments(chat.io,chat.db);
  try {
    const refresh = new Promise<unknown[]>(resolve => b.once("moment:refresh", (...args) => resolve(args)));
    changeMoment(chat.db,{id:"member-a",name:"A"},{
      action:"post",kind:"PR",caption:"100 kg",privacy:"public",photo:"",
    });
    assert.deepEqual(await refresh, []);
  } finally { clearInterval(timer); }
  seedDemo(chat.db, "member-a");
  const demo = await a.emitWithAck("chat:list");
  assert.equal(demo.filter((p: {id:string}) => p.id.startsWith("demo:")).length,6);
  assert.equal((await a.emitWithAck("chat:history",{id:"demo:an"})).length,3);
  await a.emitWithAck("message:send",{id:"demo:an",text:"test",nonce:"demo-test"});
  assert.equal((await b.emitWithAck("chat:history",{id:"demo:an"})).length,3);
  let leaked = false;
  c.on("message:new", () => { leaked = true; });
  const received = new Promise<void>(resolve => b.once("message:new", () => resolve()));
  const msg = { id: "dm:member-b", text: "hello", nonce: "1" };
  assert.equal(await a.emitWithAck("message:send",msg), true);
  await received;
  await a.emitWithAck("message:send",msg);
  const rows = await b.emitWithAck("chat:history",{id:"dm:member-a"});
  assert.equal(rows.length,1);
  assert.equal(rows[0].text,"hello");
  const contact = async () => (await a.emitWithAck("chat:list")).find((p: {id:string}) => p.id==="dm:member-b");
  assert.equal((await contact()).frequency,1);
  a.emit("chat:pin",{id:msg.id,pinned:true});
  assert.equal((await contact()).pinned,1);
  assert.equal((await b.emitWithAck("chat:list")).some((p: {pinned:number}) => p.pinned),false);
  a.emit("chat:pin",{id:msg.id,pinned:false});
  assert.equal((await contact()).pinned,0);
  assert.deepEqual(await c.emitWithAck("chat:history",{id:"dm:member-a"}),[]);
  assert.equal(leaked,false);
  const unread = async () => (await b.emitWithAck("chat:list")).find((p: {id:string}) => p.id==="dm:member-a").unread;
  assert.equal(await unread(),1);
  b.emit("chat:read",{id:"dm:member-a",last:rows[0].id});
  assert.equal(await unread(),0);
  assert.equal(await a.emitWithAck("message:send",{...msg,id:"unknown"}),false);
  await a.emitWithAck("message:send",{...msg,id:"yoga",nonce:"2"});
  assert.equal((await c.emitWithAck("chat:history",{id:"yoga"}))[0].text,"hello");
});
