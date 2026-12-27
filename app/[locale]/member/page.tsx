import {notFound} from "next/navigation";
import {localGym} from "@/lib/local-gym";
import {MemberArea} from "./member-area";

export default async function Page({searchParams}:{searchParams:Promise<{mode?:string}>}){
  if(!localGym())notFound();
  return <MemberArea register={(await searchParams).mode==="register"}/>;
}
