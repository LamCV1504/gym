import {day} from "../classes/schedule";
import {plan,sets,targetsAt,type Journal,type Phase,type Row} from "./model";
import {splitLabels,suggestions,type Split} from "./workout-splits";

const groups:Split[]=["push","pull","legs","lower","core","cardio","upper","full"];

export function groupLabel(split:Split,rows:Row[],cardio:number){
  if(split!=="auto")return splitLabels[split];
  const labels=new Set<string>();
  for(const row of rows){
    const group=groups.find(key=>suggestions[key].some(name=>name.toLowerCase()===row.name.toLowerCase()));
    if(group)labels.add(splitLabels[group]);
  }
  return [...labels].join(" / ")||(!rows.length&&cardio?"Cardio":"");
}

// Match heavier targets first, reserving higher-rep sets for later targets.
export function qualifyingSets(planned:Row[],actual:Row[]){
  const remaining=actual.filter(row=>row.done&&!row.skipped&&row.plannedExerciseId!==null)
    .sort((a,b)=>a.reps-b.reps);
  return [...planned].sort((a,b)=>b.kg-a.kg).filter(target=>{
    const i=remaining.findIndex(row=>
      (row.plannedExerciseId??row.name)===(target.plannedExerciseId??target.name)&&
      row.kg>=target.kg&&row.reps>=target.reps);
    if(i<0)return false;
    remaining.splice(i,1);
    return true;
  });
}

export function trainingDay(j:Journal,phase:Phase,d:number,today:number){
  const index=((d-phase.start)/day)%7;
  const planned=plan(phase,d);
  const log=d<=today?j.logs[d]:undefined;
  const actual=sets(log);
  const cardio=targetsAt(phase,d)?.aerobic[index]??0;
  const group=groupLabel(phase.splits?.[index]??"auto",planned.length?planned:actual,cardio);
  const met=qualifyingSets(planned,actual);
  const score=d>today||phase.splits?.[index]==="rest"?null:planned.length?met.length/planned.length:
    cardio?Math.min(1,(log?.cardio??0)/cardio):null;
  return {group,met,score,planned};
}
