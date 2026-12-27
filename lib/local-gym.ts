// Never send a deployed site's credentials to a development machine.
export function localGym(){
  const url=process.env.GYM_API_URL;
  return !process.env.VERCEL && url && /^http:\/\/(127\.0\.0\.1|localhost):[0-9]{1,5}$/.test(url) ? url : null;
}
