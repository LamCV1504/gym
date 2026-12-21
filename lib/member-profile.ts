import {memberDb} from "./member-db.mjs";
import type {User} from "@/stores/auth-store";
import type {UserProfile} from "@/modules/member/profile/typpe";
import type {Locale} from "@/i18n/types";

export function memberProfile(user:User){
  const {id,name,phone,avatar,gender}=user;
  const base:UserProfile={id,name,phone,avatar,gender};
  if(!id.startsWith("member-"))return {profile:base,revision:0,locale:null,mode:null};
  const db=memberDb();
  try{
    const row=db.prepare("SELECT name,details,locale,mode,revision FROM members LEFT JOIN preferences ON member=id WHERE id=?").get(id) as {
      name:string;details:string|null;locale:Locale|null;mode:"light"|"dark"|null;revision:number|null
    };
    const profile:UserProfile={...base,...JSON.parse(row.details??"{}"),name:row.name};
    return {profile,locale:row.locale,mode:row.mode,revision:row.revision??0};
  }finally{db.close()}
}
