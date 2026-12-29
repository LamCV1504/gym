import {useAuthStore} from "@/stores/auth-store";
export function leaveDemo(locale:string,choose=false) {
  document.cookie="falizDemo=; Path=/; Max-Age=0; SameSite=Lax";
  useAuthStore.getState().logout();
  location.assign("/"+locale+(choose?"/demo":"/home"));
}

