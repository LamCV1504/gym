import Database from "better-sqlite3";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

export function memberDb(){
  const dir=process.env.WORKOUT_DB_DIR||join(process.cwd(),".workout-data");
  mkdirSync(dir,{recursive:true,mode:0o700});
  const db=new Database(join(dir,"members.sqlite"));
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      salt TEXT NOT NULL, digest TEXT NOT NULL, registeredAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, profile TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS recovery (member TEXT PRIMARY KEY REFERENCES members(id), digest TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS preferences (
      member TEXT PRIMARY KEY REFERENCES members(id), details TEXT NOT NULL DEFAULT '{}',
      locale TEXT, mode TEXT, revision INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS recovery (member TEXT PRIMARY KEY REFERENCES members(id), digest TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
  `);
  return db;
}
