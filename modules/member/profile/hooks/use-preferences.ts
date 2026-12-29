"use client";
import { toast } from "sonner";
import {useTheme} from "@/theme/use-theme";
import {useLocaleSwitcher} from "@/i18n/use-locale-switcher";
import {useMember} from "@/stores/demo-member";
import type {Locale} from "@/i18n/types";

export async function saveProfile(id:string,body:object){
  return fetch(id.startsWith("showcase-") ? "/api/portfolio/profile" : "/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json","X-Member-Id":id},body:JSON.stringify(body)});
}

export function usePreferences(){
  const {currentLocale,changeLocale}=useLocaleSwitcher();
  const {mode,setMode}=useTheme();
  const id=useMember()?.id;
  async function apply(body:object,update:()=>void){
    if(id?.startsWith("member-") || id?.startsWith("showcase-")){
      const res=await saveProfile(id,body).catch(()=>null);
      if(!res?.ok){
        toast.error(currentLocale==="vi"?"Không lưu được cài đặt. Vui lòng thử lại.":currentLocale==="ja"?"設定を保存できませんでした。":"Could not save settings. Please retry.");
        return;
      }
    }
    update();
  }
  return {currentLocale,mode,
    changeLocale:(locale:Locale)=>apply({locale},()=>changeLocale(locale)),
    setMode:(value:"light"|"dark")=>apply({mode:value},()=>setMode(value))};
}
