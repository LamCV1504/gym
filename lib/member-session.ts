import {createHash} from "node:crypto";
import {memberDb} from "./member-db.mjs";
import type {User} from "@/stores/auth-store";

export const hashToken=(token:string)=>createHash("sha256").update(token).digest("hex");
export function sessionUser(token?:string):User|null{
  if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
  const db=memberDb();
  try{
    const row=db.prepare("SELECT profile FROM sessions WHERE hash=? AND expires>?").get(hashToken(token),Date.now()) as {profile:string}|undefined;
    if(!row)return null;
    const user=JSON.parse(row.profile) as User;
    if(user.id.startsWith("member-")&&user.role!==accountRole(user.id))return null;
    return process.env.NODE_ENV==="production"&&!user.id.startsWith("member-")?null:user;
  }finally{db.close()}
}

// Provision staff server-side. Changing the roster also invalidates stale role grants.
export function accountRole(id:string){
  return (process.env.TRAINER_ACCOUNT_IDS??"").split(",").map(s=>s.trim()).includes(id)?"trainer":"member";
}
