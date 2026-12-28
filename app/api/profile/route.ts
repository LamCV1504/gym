import type {NextRequest} from "next/server";
import {z} from "zod";
import {sessionUser} from "@/lib/member-session";
import {memberDb} from "@/lib/member-db.mjs";
import {memberProfile} from "@/lib/member-profile";
import {locales} from "@/i18n/types";

const measure=z.number().positive().optional();
const schema=z.union([
  z.strictObject({locale:z.enum(locales)}),
  z.strictObject({mode:z.enum(["light","dark"])}),
  z.strictObject({revision:z.number().int().nonnegative(),name:z.string().trim().min(1).max(100),
    details:z.strictObject({
      avatar:z.string().max(400000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/).optional(),
      email:z.string().email().max(254).optional(),gender:z.enum(["male","female","other"]).optional(),
      yearOfBirth:z.number().int().min(1900).max(new Date().getFullYear()).optional(),
      weight:measure,height:measure,bodyFat:z.number().min(0).max(100).optional(),
      chest:measure,waist:measure,hip:measure,arm:measure,thigh:measure,
      goal:z.enum(["gain_muscle","lose_weight","maintain"]).optional(),targetWeight:measure
    })})
]);
const fail=(status:number)=>new Response(null,{status});
export async function PATCH(req:NextRequest){
  const user=sessionUser(req.cookies.get("accessToken")?.value);
  if(!user)return fail(401);
  if(user.role!=="member"||!user.id.startsWith("member-")||req.headers.get("x-member-id")!==user.id)return fail(403);
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return fail(400);
  const input=parsed.data;
  const db=memberDb();
  try{
    const saved=db.transaction(()=>{
      db.prepare("INSERT OR IGNORE INTO preferences(member) VALUES (?)").run(user.id);
      if("locale" in input)db.prepare("UPDATE preferences SET locale=? WHERE member=?").run(input.locale,user.id);
      else if("mode" in input)db.prepare("UPDATE preferences SET mode=? WHERE member=?").run(input.mode,user.id);
      else{
        if(!db.prepare("UPDATE preferences SET details=?, revision=revision+1 WHERE member=? AND revision=?").run(JSON.stringify(input.details),user.id,input.revision).changes)return false;
        db.prepare("UPDATE members SET name=? WHERE id=?").run(input.name,user.id);
        db.prepare("UPDATE sessions SET profile=json_set(profile,'$.name',?) WHERE json_extract(profile,'$.id')=?").run(input.name,user.id);
      }
      return true;
    }).immediate();
    if(!saved)return fail(409);
    return Response.json(memberProfile(user),{headers:{"Cache-Control":"no-store"}});
  }finally{db.close()}
}
