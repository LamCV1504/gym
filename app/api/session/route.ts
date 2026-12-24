import {NextResponse,type NextRequest} from "next/server";
import {randomBytes,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {memberDb} from "@/lib/member-db.mjs";
import {accountRole,hashToken,sessionUser} from "@/lib/member-session";
import {loginSchema} from "@/services/schema/login.schema";
import {loginMockService} from "@/services/mock/auth.mock";
import type {User} from "@/stores/auth-store";

const fail=(status:number)=>new Response(null,{status});
const response=(user:User|null)=>NextResponse.json({user},{headers:{"Cache-Control":"private, no-store"}});
import {sameOrigin} from "@/lib/same-origin";
export function GET(req:NextRequest){
  return response(sessionUser(req.cookies.get("accessToken")?.value));
}
export async function POST(req:NextRequest){
  if(!sameOrigin(req)||!req.headers.get("content-type")?.startsWith("application/json"))return fail(403);
  const body=await req.json().catch(()=>null);
  const parsed=loginSchema.safeParse(body);
  if(!parsed.success||parsed.data.password.length>256||parsed.data.identifier.length>256)return fail(400);
  const {identifier,password}=parsed.data;
  const db=memberDb();
  try{
    const now=Date.now();
    db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
    db.prepare("DELETE FROM attempts WHERE expires<=?").run(now);
    const key=hashToken(identifier.toLowerCase());
    const attempt=db.prepare("INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count").get(key,now+600000) as {count:number};
    if(attempt.count>10)return fail(429);
    const row=db.prepare("SELECT * FROM members WHERE phone=?").get(identifier) as {id:string;phone:string;name:string;salt:string;digest:string;registeredAt:string}|undefined;
    let user:User|null=null;
    const actual=await promisify(scrypt)(password,row?.salt??randomBytes(16).toString("hex"),64) as Buffer;
    if(row&&timingSafeEqual(actual,Buffer.from(row.digest,"hex"))){
      user={id:row.id,phone:row.phone,name:row.name,registeredAt:row.registeredAt,role:accountRole(row.id),avatar:"/avatar.png"};
    }else if(!row&&process.env.NODE_ENV!=="production"){
      user=await loginMockService(parsed.data).then(r=>r.user).catch(()=>null);
    }
    if(!user||row&&!db.prepare("SELECT 1 FROM members WHERE id=? AND digest=?").get(row.id,row.digest))return fail(401);
    db.prepare("DELETE FROM attempts WHERE key=?").run(key);
    const token=randomBytes(32).toString("hex"),ttl=body.remember===true?2592000:86400;
    db.prepare("DELETE FROM sessions WHERE hash=?").run(hashToken(req.cookies.get("accessToken")?.value??""));
    db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(hashToken(token),JSON.stringify(user),now+ttl*1000);
    const res=response(user);
    res.cookies.set("accessToken",token,{path:"/",httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production"||req.nextUrl.protocol==="https:",maxAge:body.remember===true?ttl:undefined});
    res.cookies.delete("role");
    return res;
  }finally{db.close()}
}
export function DELETE(req:NextRequest){
  if(!sameOrigin(req))return fail(403);
  const db=memberDb();
  try{db.prepare("DELETE FROM sessions WHERE hash=?").run(hashToken(req.cookies.get("accessToken")?.value??""))}finally{db.close()}
  const res=response(null);
  res.cookies.delete("accessToken");
  res.cookies.delete("role");
  return res;
}
