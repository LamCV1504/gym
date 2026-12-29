export function leaveDemo(locale:string,choose=false) {
  document.cookie="falizDemo=; Path=/; Max-Age=0; SameSite=Lax";
  location.assign("/"+locale+(choose?"/demo":"/home"));
}

