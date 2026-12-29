import {trainerHandler} from "./trainer-handler";
import {branchMenu,operations,type Operation} from "./operations";
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { memberHandlers } from "./member-handlers";
import { createDemoChat } from "./chat";
import { type Role } from "./data";
import { demoUser } from "./identity";

function handlers(role:Role) {
  const user=demoUser(role);
  const now=Date.now();
  const posts=["5 km · 28:42 🏃","Squat 80 kg × 8 💪","Yoga · 07:00 🧘"].map((text,i)=>({
    id:i+1,text,name:[user.name,"Mai Anh","Huy Lê"][i],created:now-(i+1)*3600000,mine:Number(!i),
    likes:12-i,liked:0,photo:1,comments:[{id:1,name:"Linh",text:"🔥🔥"}],
  }));
  const photos=new Map<number,string>([[1,"/gym1.jpg"],[2,"/inboy.jpg"],[3,"/log-in-background.jpg"]]);
  const chat=createDemoChat(user.id);
  const stories=["Morning Yoga","Body Pump"].map((kind,i)=>({
    id:String(i+1),author:"coach"+i,name:["Mai Anh","Huy Lê"][i],kind,created:now-i*600000,
    avatar:"/avatar"+(i+1)+".jpg",photo:["/gym1.jpg","/inboy.jpg"][i],caption:kind+" · FALIZ",
    views:12,reactions:[] as string[],replies:[] as string[],following:true,privacy:"public",seen:false,reported:false,reaction:"",
  }));
  const blocked=new Set<string>();
  return [
    ...memberHandlers(role),
    ...(role==="pt"?[trainerHandler()]:[]),
    http.get("/api/portfolio/branch/:key",({params})=>{
      const key=params.key as Operation;
      if(!(role==="branch-manager"||role==="staff")||!branchMenu(role==="branch-manager").some(x=>x.href==="/home?branch="+key))return new HttpResponse(null,{status:403});
      return HttpResponse.json(operations[key].slice(1));
    }),
    http.post("/api/portfolio/chat",async ({request})=>{
      const {event,body}=await request.json() as {event:string;body:Parameters<typeof chat>[1]};
      return HttpResponse.json(chat(event,body));
    }),
    http.get("/api/portfolio/feeds",({request})=>{
      const q=new URL(request.url).searchParams;
      if(q.has("myPhotos"))return HttpResponse.json(posts.filter(p=>p.mine && p.photo).map(p=>p.id));
      const photo=photos.get(Number(q.get("photo")));
      if(photo)return fetch(photo);
      if(q.has("photo"))return new HttpResponse(null,{status:404});
      return HttpResponse.json(posts.filter(p=>(!q.has("mine")||p.mine)&&(!q.has("post")||p.id===Number(q.get("post")))));
    }),
    http.post("/api/portfolio/feeds",async({request})=>{
      const b=await request.json() as {action:string;id:number;text:string;liked:boolean;photo:string};
      const post=posts.find(p=>p.id===b.id);
      if(b.action==="post"){
        const id=Date.now();
        if(b.photo)photos.set(id,b.photo);
        posts.unshift({id,text:b.text,name:user.name,created:id,mine:1,likes:0,liked:0,photo:Number(!!b.photo),comments:[]});
      }
      if(post && b.action==="like"){post.likes+=Number(b.liked)-post.liked;post.liked=Number(b.liked)}
      if(post && b.action==="comment")post.comments.push({id:Date.now(),name:user.name,text:b.text});
      if(post?.mine && b.action==="delete")posts.splice(posts.indexOf(post),1);
      return HttpResponse.json({ok:true});
    }),
    http.get("/api/portfolio/moments",()=>HttpResponse.json({stories,blocked:[...blocked]})),
    http.post("/api/portfolio/moments",async({request})=>{
      const b=await request.json() as Record<string,string> & {ids:string[]};
      const item=stories.find(s=>s.id===b.id);
      if(b.action==="post"){
        const id=String(Date.now());
        stories.unshift({id,author:user.id,name:user.name,avatar:user.avatar,created:Date.now(),kind:b.kind,photo:b.photo,caption:b.caption,privacy:b.privacy,views:0,reactions:[],replies:[],seen:true,following:false,reported:false,reaction:""});
        return HttpResponse.json({id});
      }
      if(b.action==="seen")stories.forEach(s=>{if(b.ids.includes(s.id))s.seen=true});
      if(b.action==="unblock")blocked.delete(b.id);
      if(["follow","unfollow"].includes(b.action))stories.forEach(s=>{if(s.author===b.id)s.following=b.action==="follow"});
      if(item){
        if(b.action==="block")blocked.add(item.author);
        if(b.action==="react")item.reaction=b.reaction;
        if(b.action==="report")item.reported=true;
        if(b.action==="reply")item.replies.push(b.text);
        if(item.author===user.id && b.action==="privacy")item.privacy=b.privacy;
        if(item.author===user.id && b.action==="delete")stories.splice(stories.indexOf(item),1);
      }
      return HttpResponse.json({id:b.id});
    }),
  ];
}

let startup: Promise<unknown> | undefined;
let worker: ReturnType<typeof setupWorker> | undefined;
let activeRole: Role | undefined;
export async function loadDemo(role:Role) {
  worker ??= setupWorker();
  if (role !== activeRole) {
    worker.resetHandlers(...handlers(role));
    activeRole = role;
  }
  startup ??= worker.start({
    quiet:true,onUnhandledRequest:"bypass",serviceWorker:{url:"/mockServiceWorker.js?dashboard",options:{scope:"/"}},
  });
  await startup;
  const response=await fetch("/api/portfolio/account",{cache:"no-store",credentials:"omit"});
  if(!response.ok)throw new Error("Demo unavailable");
  return response.json();
}
