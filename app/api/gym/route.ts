import {NextRequest,NextResponse} from "next/server";
import {localGym} from "@/lib/local-gym";
import {sameOrigin} from "@/lib/same-origin";
import {z} from "zod";

const pair=z.object({accessToken:z.string().min(1),refreshToken:z.string().min(1),expiresIn:z.number()});
const credentials=z.object({email:z.string().trim().email().max(254),password:z.string().min(1).max(128)});
const uuid = "[a-f0-9-]{36}";
const allowed = new RegExp(`^(?:GET /(?:members(?:/${uuid}/(?:membership|workout-summary))?|classes/(?:managed|${uuid}/roster)|community/feed|chat/rooms/(?:trainer|branch|class|followers)(?:/${uuid}/messages)?)|POST /(?:classes(?:/${uuid}/cancel)?|community/posts|chat/rooms/(?:trainer|branch|class|followers)/${uuid}/messages)|PATCH /classes/${uuid}(?:/roster/${uuid}/attendance)?)$`);
const action=z.discriminatedUnion("action",[
 z.object({action:z.literal("trainer"),method:z.enum(["GET","PATCH","POST"]),path:z.string(),payload:z.record(z.string(),z.unknown()).optional(),after:z.uuid().optional()}),
 credentials.extend({action:z.literal("login")}),
 credentials.extend({action:z.literal("register"),name:z.string().trim().min(1).max(100),password:z.string().min(6).max(128)}),
 z.object({action:z.literal("logout")}),
 z.object({action:z.literal("workout"),name:z.string().trim().min(1).max(100),sets:z.number().int().min(1).max(30),reps:z.number().int().min(1).max(1000),weightKg:z.number().min(0).max(9999.99)}),
]);

async function handle(req:NextRequest){
 const origin=localGym();
 if(!origin)return new Response(null,{status:404});
 let access=req.cookies.get("gymAccess")?.value;
 let refresh=req.cookies.get("gymRefresh")?.value;
 let tokens:z.infer<typeof pair>|undefined;
 function reply(value:unknown,status=200,clear=false){
   const res=NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
   const opts={httpOnly:true,sameSite:"strict" as const,path:"/api/gym",secure:req.nextUrl.protocol==="https:"};
   if(clear||tokens){
     res.cookies.set("gymAccess",clear?"":tokens!.accessToken,{...opts,maxAge:clear?0:tokens!.expiresIn});
     res.cookies.set("gymRefresh",clear?"":tokens!.refreshToken,{...opts,maxAge:clear?0:604800});
   }
   return res;
 }
 function call(path:string,body?:unknown,token?:string,method=body?"POST":"GET"){
   return fetch(origin+path,{method,cache:"no-store",redirect:"error",
     signal:AbortSignal.timeout(10000),headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
     body:body?JSON.stringify(body):undefined});
 }
 async function renew(){
   if(!refresh)return false;
   const res=await call("/auth/refresh",{refreshToken:refresh});
   if(res.status===401)return false;
   if(!res.ok)throw Error("Refresh unavailable");
   tokens=pair.parse(await res.json());
   access=tokens.accessToken;
   refresh=tokens.refreshToken;
   return true;
 }
 try{
   if(req.method==="POST"){
     if(!sameOrigin(req)||!req.headers.get("content-type")?.startsWith("application/json"))return reply(null,403);
     const parsed=action.safeParse(await req.json().catch(()=>null));
     if(!parsed.success)return reply(null,400);
     const data=parsed.data;
     if(data.action==="logout"){
       if(refresh)await call("/auth/logout",{refreshToken:refresh}).catch(()=>null);
       return reply(null,200,true);
     }
     if(data.action==="login"||data.action==="register"){
       const {email,password}=data;
       if(data.action==="register"){
         const reg=await call("/auth/register",{email,password,name:data.name});
         if(!reg.ok)return reply(null,reg.status);
       }
       const res=await call("/auth/login",{email,password});
       if(!res.ok)return reply(null,res.status);
       tokens=pair.parse(await res.json());
       return reply({ok:true});
     }
     if(data.action==="trainer"){
       if(!allowed.test(data.method+" "+data.path))return reply(null,400);
       if(!access&&!await renew())return reply(null,401,true);
       let profile=await call("/account/profile",undefined,access);
       if(profile.status===401&&await renew())profile=await call("/account/profile",undefined,access);
       if(!profile.ok)return reply(null,profile.status,profile.status===401);
       if((await profile.json()).role!=="TRAINER")return reply(null,403);
       const query=new URLSearchParams();
       if(data.after)query.set("after",data.after);
       if(data.path==="/classes/managed"){
         const now=Date.now();
         query.set("from",new Date(now-14*86400000).toISOString());
         query.set("to",new Date(now+60*86400000).toISOString());
       }
       const result=await call(data.path+(query.size?"?"+query:""),data.payload,access,data.method);
       return reply(await result.json().catch(()=>null),result.status===204?200:result.status);
     }
     const body={performedAt:new Date().toISOString(),title:data.name,exercises:[{
       name:data.name,sets:Array.from({length:data.sets},()=>({reps:data.reps,weightKg:data.weightKg}))
     }]};
     if(!access&&!await renew())return reply(null,401,true);
     let res=await call("/workouts",body,access);
     if(res.status===401&&await renew())res=await call("/workouts",body,access);
     return reply(res.ok?await res.json():null,res.status,res.status===401);
   }
   if(!access&&!await renew())return reply(null,401,true);
   let profile=await call("/account/profile",undefined,access);
   if(profile.status===401&&await renew())profile=await call("/account/profile",undefined,access);
   if(!profile.ok)return reply(null,profile.status,profile.status===401);
   const account=await profile.json();
   if(account.role==="TRAINER")return reply({profile:account});
   const [membership,workouts,classes,bookings]=await Promise.all(
     ["/account/membership","/workouts","/classes","/classes/bookings/me"].map(async path=>{
       const r=await call(path,undefined,access);
       if(r.status===403||r.status===404)return null;
       if(!r.ok)throw Error("Service unavailable");
       return r.json();
     }));
   return reply({profile:account,membership,workouts,classes,bookings});
 }catch{return reply(null,502)}
}
export const GET=handle;
export const POST=handle;
