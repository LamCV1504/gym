import {day,midnight,hour} from "../classes/schedule";

export type Row = {plannedExerciseId?:string|null; skipped?:boolean; name:string; kg:number; reps:number; done:boolean; rest?:number; secondsPerRep?:number};
export type Log = {rows:Row[]; minutes:number; cardio:number; finished:boolean; burned?:number; estimatedBurn?:boolean};
export type Body = {weight:number; fat:number; muscle:number; waist?:number};
export type Macros = { protein:number; carbs:number; fat:number };
export type Meal = Macros & { name:string; slot:string };
export type Targets = {
  autoBurn?:boolean[]; autoTime?:boolean[];
  training:Macros; rest:Macros;
  habits:Record<string,number>;
  schedule?:Record<string,number[]>;
  burn:number[]; duration:number[]; aerobic:number[];
  increase:number;
};
export type Goal = {
  ptContractId?:string; id?:string; memberId?:string; source?:"SELF"|"TRAINER"; trainerId?:string; trainerName?:string;
  approvedAt?:number;
  description?:string;
 name:string; start:number; end:number; baseline:Body; target:Body };
export type Phase = Body & {
  id?:string; goalId?:string;
  splits?:import("./workout-splits").Split[];
  manual?:(keyof Body)[]; startedAt?:number;
  targets?:Targets;
  revisions?:{ from:number; targets:Targets }[];

  start:number; end:number; goal:string; frequency:number; adherence:number; cardio:number;
  exercise:string; record:number; week:Row[][];
};
export type GoalReview = {note:string;adherence:number|null;body:Record<number,Body>};
export type Journal = { paused?:import("./coaching").Plan & {since:number}; links?:Record<number,{goalId:string|null;phaseId:string|null}>; builder?:import("./planning").Builder; reviews?:Record<number,{date:number;note:string}>; goal?:Goal; goalDraft?:Goal; pending?:Phase[]; history?:{goal:Goal;starts:number[];closed:number;review?:GoalReview}[]; draft?:Phase; meals?:Record<number,Meal[]>; habits?:Record<number,Record<string,number>>; saved?:string[]; phases:Phase[]; logs:Record<number,Log>; body:Record<number,Body>};
export const iso = (date:number)=>new Date(date+7*hour).toISOString().slice(0,10);
export const parse = (date:string)=>Date.parse(date+"T00:00:00+07:00");
export const days = (start:number,end:number)=>Array.from({length:1+(end-start)/day},(_,i)=>start+i*day);
export const plannedPhase = (j:Journal,d:number)=>j.phases.find(p=>p.start<=d && d<=p.end &&
  !j.history?.some(h=>h.closed<d&&h.starts.includes(p.start)));
export function phaseAt(j:Journal,d:number){
  const p=plannedPhase(j,d);
  if(!p)return;
  const link=j.links?.[d];
  if(link && (link.phaseId!==(p.id??null)||link.goalId!==(p.goalId??null)))return;
  if(!link&&p.goalId&&(j.logs[d]||j.meals?.[d]?.length||j.habits?.[d]||j.body[d]))return;
  return p;
}
export function linkDay(j:Journal,d:number,p:Phase|null=plannedPhase(j,d)??null):Journal{
  return {...j,links:{...j.links,[d]:{goalId:p?.goalId??null,phaseId:p?.id??null}}};
}
export function targetsAt(p:Phase|undefined,d:number){
  return p?.revisions?.length ? p.revisions.filter(v=>v.from<=d).at(-1)?.targets : p?.targets;
}
export function scheduled(p:Phase|undefined,d:number){
  if(!p||d<p.start||d>p.end)return false;
  const index=(d-p.start)/day%7;
  const split=p.splits?.[index];
  if(split==="rest")return false;
  return !!p.week[index]?.length||!!(split&&split!=="auto")||!!targetsAt(p,d)?.aerobic[index];
}
export function plan(p:Phase|undefined,d:number){
  if(!p || d<p.start || d>p.end) return [];
  const offset=(d-p.start)/day;
  if(p.splits?.[offset%7]==="rest")return [];
  const rows=p.week[offset%7] ?? [];
  const delta=Math.floor(offset/7)*(targetsAt(p,d)?.increase ?? 0);
  return rows.map(r=>({...r,kg:r.kg ? r.kg+delta : 0}));
}
export const sets = (log?:Log)=>log?.rows.filter(r=>r.done) ?? [];
export const volume = (rows:Row[])=>rows.reduce((n,r)=>n+r.kg*r.reps,0);
export const best = (rows:Row[],name:string)=>rows.reduce((n,r)=>r.name===name?Math.max(n,r.kg):n,0);
export function status(j:Journal,d:number,today:number){
  const log=j.logs[d];
  if(log?.finished) return "completed";
  if(sets(log).length || log?.cardio) return d<today?"partial":"active";
  const p=phaseAt(j,d);
  if(!scheduled(p,d)) return p?"rest":"free";
  return d<today?"missed":"scheduled";
}
export const workoutApi = {
  get(key:string):Journal {
    return JSON.parse(localStorage.getItem(key) ?? '{"phases":[],"logs":{},"body":{}}');
  },
  save(key:string,previous:Journal,next:Journal,date?:number,home=false){
    if(home && date!==midnight(Date.now())) throw Error("Day changed");
    if(date!==undefined && (!Number.isFinite(date)||date>midnight(Date.now()))) throw Error("Date");
    if(JSON.stringify(this.get(key))!==JSON.stringify(previous)) throw Error("Stale");
    localStorage.setItem(key,JSON.stringify(next));
    return next;
  }
};
export function activePhases(j:Journal){
  const archived=new Set(j.history?.flatMap(entry=>entry.starts));
  return j.phases.filter(p=>!archived.has(p.start)&&(!p.goalId||p.goalId===j.goal?.id));
}
export function archive(j:Journal,today:number,review?:GoalReview):Journal{
  if(!j.goal)return j;
  return {...j,goal:undefined,draft:j.goalDraft?j.draft:undefined,history:[...j.history??[],{goal:j.goal,starts:activePhases(j).map(p=>p.start),closed:today,review}]};
}
