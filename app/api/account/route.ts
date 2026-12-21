import {randomBytes,randomUUID,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {NextResponse,type NextRequest} from "next/server";
import {z} from "zod";
import {memberDb} from "@/lib/member-db.mjs";
import {hashToken,sessionUser} from "@/lib/member-session";
import {isDemoPhone} from "@/services/mock/auth.mock";
import {sameOrigin} from "@/lib/same-origin";

const phone=z.string().trim().regex(/^\+?\d{8,15}$/);
const password=z.string().min(12).max(256);
const schema=z.discriminatedUnion("action",[
  z.object({action:z.literal("register"),phone,password,name:z.string().trim().min(1).max(100)}),
  z.object({action:z.literal("change"),password,current:z.string().min(1).max(256)}),
  z.object({action:z.literal("reset"),phone,password,code:z.string().trim().regex(/^[a-f0-9]{32}$/i)})
]);
const fail=(status:number)=>new Response(null,{status});
const derive=promisify(scrypt);

export async function POST(req:NextRequest){
  if(!sameOrigin(req))return fail(403);
  if(!req.headers.get("content-type")?.startsWith("application/json"))return fail(415);
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return fail(400);
  const input=parsed.data;
  const token=req.cookies.get("accessToken")?.value;
  const user=sessionUser(token);
  const number=input.action==="change"?user?.phone:input.phone;
  if(!number||(input.action==="change"&&!user?.id.startsWith("member-")))return fail(401);
  const db=memberDb();
  try{
    const now=Date.now(),key=hashToken(input.action+":"+number);
    db.prepare("DELETE FROM attempts WHERE expires<=?").run(now);
    const {count}=db.prepare("INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count").get(key,now+600000) as {count:number};
    if(count>8)return fail(429);
    const row=db.prepare("SELECT id,salt,digest FROM members WHERE phone=?").get(number) as {id:string;salt:string;digest:string}|undefined;
    if(input.action==="register"){
      if(row||isDemoPhone(number))return fail(409);
    }else if(input.action==="change"){
      if(!row||row.id!==user?.id||!timingSafeEqual(await derive(input.current,row.salt,64) as Buffer,Buffer.from(row.digest,"hex")))return fail(401);
      if(input.current===input.password)return fail(400);
    }else if(!row||!db.prepare("SELECT 1 FROM recovery WHERE member=? AND digest=?").get(row.id,hashToken(input.code.toLowerCase())))return fail(401);

    const id=row?.id??"member-"+randomUUID();
    const salt=randomBytes(16).toString("hex");
    const digest=(await derive(input.password,salt,64) as Buffer).toString("hex");
    const code=randomBytes(16).toString("hex");
    const saved=db.transaction(()=>{
      if(input.action==="register"){
        if(!db.prepare("INSERT OR IGNORE INTO members VALUES (?,?,?,?,?,?)").run(id,number,input.name,salt,digest,new Date().toISOString().slice(0,10)).changes)return false;
      }else{
        if(!db.prepare("UPDATE members SET salt=?,digest=? WHERE id=? AND digest=?").run(salt,digest,id,row!.digest).changes)return false;
        db.prepare("DELETE FROM sessions WHERE json_extract(profile,'$.id')=? AND hash<>?").run(id,input.action==="change"?hashToken(token!):"");
      }
      db.prepare("INSERT OR REPLACE INTO recovery VALUES (?,?)").run(id,hashToken(code));
      db.prepare("DELETE FROM attempts WHERE key IN (?,?)").run(key,hashToken(number));
      return true;
    }).immediate();
    if(!saved)return fail(409);
    return NextResponse.json({code},{headers:{"Cache-Control":"no-store"}});
  }finally{db.close()}
}
