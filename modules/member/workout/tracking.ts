import { day } from "../classes/schedule";
import { phaseAt, plan, targetsAt, type Journal, type Macros, type Body } from "./model";

export const nutrients = ["protein","carbs","fat"] as const;
export const units: Record<string,string> = { sleep:"h", water:"L", steps:"", mobility:"min" };
export const macroEnergy = (m:Macros) => ({protein:4*m.protein,carbs:4*m.carbs,fat:9*m.fat});
export const energy = (m:Macros) => {
  const kcal=macroEnergy(m);
  return kcal.protein+kcal.carbs+kcal.fat;
};
export const fraction = (n:number,goal:number) => goal>0 ? Math.min(1,Math.max(0,n/goal)) : 0;
export const average = (values:number[]) => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;

export function daily(j:Journal,d:number){
  const phase=phaseAt(j,d);
  const index=phase ? (d-phase.start)/day%7 : 0;
  const targets=targetsAt(phase,d);
  const training=plan(phase,d).length>0;
  const nutrition=targets?.[training?"training":"rest"];
  const meals=j.meals?.[d] ?? [];
  const macros=meals.reduce((sum,m)=>({
    protein:sum.protein+m.protein, carbs:sum.carbs+m.carbs, fat:sum.fat+m.fat
  }),{protein:0,carbs:0,fat:0});
  const values=j.habits?.[d] ?? {};
  const habits=Object.entries(targets?.habits ?? {}).filter(([key,target])=>
    target>0 && (targets?.schedule?.[key]?.includes(index) ?? true)
  ).map(([key,target])=>({key,target,value:values[key],unit:units[key]??""}));
  const recorded=habits.filter(h=>h.value!=null);
  const extraKeys=Object.keys(values).filter(key=>!habits.some(h=>h.key===key));
  const visibleHabits=[...habits,...extraKeys.map(key=>({key,value:values[key],target:0,unit:Object.hasOwn(units,key)?units[key]:""}))];
  return {phase,index,training,targets,nutrition,meals,macros,habits,visibleHabits,values,
    habitScore:average(recorded.map(h=>fraction(h.value,h.target))),
    macroScore:nutrition && meals.length ? average(nutrients.filter(k=>nutrition[k]>0).map(k=>
      Math.max(0,1-Math.abs(macros[k]-nutrition[k])/nutrition[k]))) : null
  };
}

export function goalStats(j:Journal,today:number){
  const goal=j.goal;
  if(!goal) return;
  const dates=Object.keys(j.body).map(Number).filter(d=>d>=goal.start && d<=today && d<=goal.end).sort((a,b)=>b-a);
  const metrics=(["weight","muscle","fat","waist"] as (keyof Body)[]).flatMap(key=>{
    const start=goal.baseline[key], target=goal.target[key];
    if(!start || !target) return [];
    const date=dates.find(d=>j.body[d][key]!=null);
    const current=date==null ? start : j.body[date][key]!;
    const ratio=start===target ? Number(current===target) : Math.max(0,Math.min(1,(current-start)/(target-start)));
    return [{key,current,target,start,ratio:date==null?0:ratio,date}];
  });
  return {metrics,progress:Math.round(100*(average(metrics.map(m=>m.ratio))??0))};
}
