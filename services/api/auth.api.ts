import type { LoginFormValues } from "../schema/login.schema";
import type {User} from "@/stores/auth-store";

export async function loginApi(data:LoginFormValues,remember:boolean):Promise<{user:User}>{
  const res=await fetch("/api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,remember})});
  if(!res.ok)throw Error("Login failed");
  return res.json();
}
