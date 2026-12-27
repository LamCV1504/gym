import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {createRequire} from "node:module";

const api = "http://127.0.0.1:3001";
if (!process.env.GYM_EXTERNAL) {
  const cwd=resolve(process.env.GYM_BE_DIR || "../gym-be");
  if(!existsSync(resolve(cwd,"compose.yaml")))throw Error("Clone gym-be next to gym, or set GYM_BE_DIR.");
  const docker=spawnSync("docker",["compose","-p","faliz-local","up","-d","--build"],{
    cwd,stdio:"inherit",
    env:{...process.env,API_PORT:"3001",JWT_SECRET:process.env.JWT_SECRET || randomBytes(48).toString("hex")}
  });
  if(docker.error)throw docker.error;
  if(docker.status!==0)process.exit(1);
}
let ready=false;
for(let i=0;i<45;i++){
  try{
    const res=await fetch(api+"/auth/me",{signal:AbortSignal.timeout(1500),redirect:"error"});
    if(res.status===401){ready=true;break}
  }catch{}
  await new Promise(resolve=>setTimeout(resolve,1000));
}
if(!ready)throw Error("gym-be not ready on 127.0.0.1:3001. Check Docker Compose logs.");
console.log("Faliz Gym · http://127.0.0.1:3000/en/member");
const next=createRequire(import.meta.url).resolve("next/dist/bin/next");
const server=spawnSync(process.execPath,[next,"dev","-H","127.0.0.1","-p","3000"],{
  stdio:"inherit",env:{...process.env,GYM_API_URL:api}
});
if(server.error)throw server.error;
process.exitCode=server.status??1;
