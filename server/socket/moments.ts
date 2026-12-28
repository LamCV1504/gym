import type { Server } from "socket.io";
import type Database from "better-sqlite3";
import { initMoments, expireMoments } from "../../lib/moments";

export function watchMoments(io: Server, db: Database.Database) {
  initMoments(db);
  const revision = db.prepare("SELECT version FROM moment_revision WHERE id=1").pluck();
  let last = revision.get();
  let cleanup = 0;
  // Next and Socket.IO run in separate processes. Only signal a refresh, never broadcast content.
  return setInterval(() => {
    try {
      if (Date.now() >= cleanup) {
        expireMoments(db);
        cleanup = Date.now() + 60000;
      }
      const next = revision.get();
      if (next !== last) {
        last = next;
        io.emit("moment:refresh");
      }
    } catch (error) { console.error("Moment sync failed", error); }
  }, 750).unref();
}
