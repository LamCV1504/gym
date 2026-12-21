import Database from "better-sqlite3";
import {createHash,randomBytes} from "node:crypto";
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import type {NextRequest} from "next/server";
import {sessionUser} from "@/lib/member-session";

export const runtime="nodejs";
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");
const fail=(status:number)=>new Response(null,{status});
const headers={"Cache-Control":"private, no-store"};

// The mock member ID is shared. Only the random bearer capability identifies a journal.
function handle(request:NextRequest,content?:string){
  const user=sessionUser(request.cookies.get("accessToken")?.value);
  if(!user)return fail(401);
  if(user.role!=="member")return fail(403);
  const personal=user.id.startsWith("member-");
  if(personal&&request.headers.get("x-member-id")!==user.id)return fail(403);
  const create=request.method==="POST";
  const code=create?randomBytes(32).toString("hex"):request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!personal&&!code)return fail(403);
  const id=personal?"account:"+user.id:hash(code!);
  const dir=process.env.WORKOUT_DB_DIR||join(process.cwd(),".workout-data");
  mkdirSync(dir,{recursive:true});
  const db=new Database(join(dir,"journals.sqlite"));
  try{
    db.exec("CREATE TABLE IF NOT EXISTS journals (id TEXT PRIMARY KEY, revision TEXT NOT NULL, content TEXT NOT NULL)");
    if(content===undefined){
      const row=db.prepare("SELECT revision,content FROM journals WHERE id=?").get(id) as {revision:string;content:string}|undefined;
      if(!row)return fail(404);
      if(row.revision===request.headers.get("if-none-match"))return new Response(null,{status:304,headers});
      return Response.json(row,{headers});
    }
    const revision=hash(content);
    if(create){
      if(!db.prepare("INSERT OR IGNORE INTO journals VALUES (?,?,?)").run(id,revision,content).changes)return fail(409);
      return Response.json(personal?{revision}:{code,revision},{status:201,headers});
    }
    const expected=request.headers.get("if-match");
    if(!expected)return fail(428);
    const result=db.prepare("UPDATE journals SET revision=?,content=? WHERE id=? AND revision=?").run(revision,content,id,expected);
    // A client may retry after the original response was lost.
    const current=result.changes||db.prepare("SELECT 1 FROM journals WHERE id=? AND revision=?").get(id,revision);
    return current?Response.json({revision},{headers}):fail(409);
  }finally{db.close()}
}

export function GET(request:NextRequest){return handle(request)}
async function write(request:NextRequest){
  if(request.headers.get("content-type")!=="application/json")return fail(415);
  if(Number(request.headers.get("content-length"))>5_242_880)return fail(413);
  const content=await request.text();
  if(Buffer.byteLength(content)>5_242_880)return fail(413);
  try{
    const j=JSON.parse(content);
    if(!Array.isArray(j.phases)||!j.logs||!j.body)return fail(400);
  }catch{return fail(400)}
  return handle(request,content);
}
export const POST=write;
export const PUT=write;
