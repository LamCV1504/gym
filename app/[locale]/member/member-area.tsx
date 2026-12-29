"use client";
import { GymTrainer } from "@/modules/trainer/gym-trainer";
import { MemberBreadcrumb } from "@/components/layout/member-breadcrumb";
import { GymLogo } from "@/components/layout/logo";
import {useEffect,useState,type FormEvent} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

type Session={id:string;title:string;startsAt:string;availableSeats:number};
type Data={
 profile:{id:string;branchId:string|null;name:string;email:string;role:string};
 membership:{status:string;package?:{name:string}}|null;
 workouts:{items:{id:string;title:string;performedAt:string;exerciseCount:number}[]}|null;
 classes:{items:Session[]}|null;
 bookings:{items:{id:string;session:Session;status:string}[]}|null;
};
const date=(time:string)=>new Date(time).toLocaleString();
const panel="rounded-2xl border bg-card p-6 space-y-4";
const endpoint="/api/gym";

export function MemberArea({register}:{register:boolean}){
 const [data,setData]=useState<Data|null>(null);
 const [create,setCreate]=useState(register);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 async function refresh(){
   const r=await fetch(endpoint,{cache:"no-store"});
   if(r.status===401){setData(null);return}
   if(!r.ok)throw Error("Cannot load account. Check that gym-be is running on port 3001.");
   setData(await r.json());
 }
 useEffect(()=>{
   let active=true;
   const timer=setTimeout(()=>{refresh().catch(e=>setError(e.message)).finally(()=>{if(active)setBusy(false)})},0);
   return ()=>{active=false;clearTimeout(timer)};
 },[]);
 async function submit(action:string,event?:FormEvent<HTMLFormElement>){
   event?.preventDefault();
   const form=event?.currentTarget;
   const fields:Record<string,unknown>=form?Object.fromEntries(new FormData(form)):{};
   if(action==="workout")for(const k of ["sets","reps","weightKg"])fields[k]=Number(fields[k]);
   setError("");setBusy(true);
   try{
     const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...fields})});
     if(!r.ok){
       if(r.status===401)setData(null);
       throw Error(({400:"Check your details and try again.",401:action==="login"?"Incorrect email or password.":"Sign in again.",409:"This email is registered. Sign in instead.",429:"Too many attempts. Try again in a minute.",502:"Cannot reach gym-be. Check the local server."} as Record<number,string>)[r.status]||"Request unsuccessful.");
     }
     if(action==="logout"){setData(null);setCreate(false);return}
     form?.reset();
     await refresh();
   }catch(e){setError(e instanceof Error?e.message:"Request failed.")}
   finally{setBusy(false)}
 }
 return <main className="page-main pt-4 space-y-6">
   {data?.profile.role!=="TRAINER"&&<MemberBreadcrumb />}
   <header className="flex items-center justify-between"><b className="text-xl italic"><GymLogo /> <small className="text-primary-text not-italic text-xs"> / Local</small></b>
   {data&&<Button variant="outline" disabled={busy} onClick={()=>submit("logout")}>Sign out</Button>}</header>
   {error&&<p role="alert" className="text-destructive">{error}</p>}
   {!data?<form className={panel+" mx-auto max-w-md"} onSubmit={e=>submit(create?"register":"login",e)}>
     <h1 className="text-2xl font-semibold">{create?"Create your account":"Member sign in"}</h1>
     {create&&<label className="block">Name<Input name="name" required maxLength={100}/></label>}
     <label className="block">Email<Input name="email" type="email" required autoComplete="username"/></label>
     <label className="block">Password<Input name="password" type="password" required minLength={create?6:1} maxLength={128} autoComplete={create?"new-password":"current-password"}/></label>
     {create&&<small className="block">Use at least 6 characters.</small>}
     <Button disabled={busy} type="submit">{create?"Create account":"Sign in"}</Button>
     <Button type="button" variant="ghost" onClick={()=>{setCreate(!create);setError("")}}>{create?"Use existing account":"Register"}</Button>
   </form>:<>
   {data.profile.role==="TRAINER"?<GymTrainer key={data.profile.id} profile={data.profile} expired={()=>setData(null)}/>:<>
   <section className={panel}><h1 className="text-3xl font-semibold">{data.profile.name}</h1>
    <p>{data.profile.email} · {data.profile.role}</p><p>Membership · {data.membership?.package?.name} {data.membership?.status??"Unavailable"}</p></section>
   <div className="grid gap-5 md:grid-cols-2">
    {data.workouts&&<form className={panel} onSubmit={e=>submit("workout",e)}>
     <h2 className="text-xl font-semibold">Log a workout</h2>
     <label className="block">Exercise<Input required name="name" maxLength={100} placeholder="Bench press"/></label>
     <div className="grid grid-cols-3 gap-3">
      <label>Sets<Input name="sets" type="number" required min={1} max={30} defaultValue={3}/></label>
      <label>Reps<Input name="reps" type="number" required min={1} max={1000} defaultValue={10}/></label>
      <label>Weight (kg)<Input name="weightKg" type="number" required min={0} max={9999.99} step={0.01} defaultValue={0}/></label>
     </div>
     <Button type="submit" disabled={busy}>Save workout</Button>
    </form>}
    <section className={panel}><h2 className="text-xl font-semibold">Recent workouts</h2>
     {data.workouts?.items.length?data.workouts.items.map(w=><p key={w.id}>{w.title||"Workout"} · {date(w.performedAt)}</p>):"No workouts yet."}</section>
    <section className={panel}><h2 className="text-xl font-semibold">Upcoming classes</h2>
     {data.classes?.items.length?data.classes.items.map(s=><p key={s.id}>{s.title} · {date(s.startsAt)} · {s.availableSeats} seats</p>):"No upcoming classes."}</section>
    <section className={panel}><h2 className="text-xl font-semibold">My bookings</h2>
     {data.bookings?.items.length?data.bookings.items.map(b=><p key={b.id}>{b.session.title} · {b.status}</p>):"No bookings."}</section>
   </div></>}</>}
 </main>;
}
