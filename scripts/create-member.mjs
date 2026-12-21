// Run from project root. Credentials are read from stdin, never command arguments.
import {randomBytes,randomUUID,scryptSync} from "node:crypto";
import {memberDb} from "../lib/member-db.mjs";

const [phone,name]=process.argv.slice(2);
if(!/^\+?\d{8,15}$/.test(phone)||!name?.trim())throw Error("Usage: node scripts/create-member.mjs PHONE NAME < password-file");
let input="";
process.stdin.setEncoding("utf8");
for await(const chunk of process.stdin)input+=chunk;
const password=input.replace(/\r?\n$/,"");
if(password.length<12||password.length>256||/[\r\n]/.test(password))throw Error("Expected one password of 12–256 characters");
const salt=randomBytes(16).toString("hex");
const digest=scryptSync(password,salt,64).toString("hex");
const db=memberDb();
try{
  db.prepare("INSERT INTO members VALUES (?,?,?,?,?,?)").run("member-"+randomUUID(),phone,name.trim(),salt,digest,new Date().toISOString().slice(0,10));
  console.log("Member created");
}finally{db.close()}
