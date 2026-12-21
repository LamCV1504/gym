import {ChevronLeft,ChevronRight} from "lucide-react";
import {Button} from "@/components/ui/button";
import {CardHeader,CardTitle} from "@/components/ui/card";
import {day} from "../classes/schedule";
import {useClasses} from "../classes/hooks/use-classes";
import {iso,type Phase} from "./model";
import {heading} from "./goal-charts";

export function phaseWeek(phase:Phase,date:number){
  const selected=Math.max(phase.start,Math.min(date,phase.end));
  const week=Math.floor((selected-phase.start)/(7*day));
  const start=phase.start+week*7*day;
  return {selected,week,start,end:Math.min(start+6*day,phase.end)};
}

export function PhaseWeekHeader({phase,date,today,choose}:{
  phase:Phase;date:number;today:number;choose:(d:number)=>void
}){
  const {tr}=useClasses();
  const {selected,week,start,end}=phaseWeek(phase,date);
  return (
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className={heading}>{tr("Tuần","Week","週")} {week+1} · {iso(start)} → {iso(end)}</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" disabled={start===phase.start} aria-label={tr("Tuần trước","Previous week","前週")} onClick={()=>choose(selected-7*day)}><ChevronLeft/></Button>
            {today>=phase.start&&today<=phase.end&&<Button variant="secondary" onClick={()=>choose(today)}>{tr("Hôm nay","Today","今日")}</Button>}
            <Button variant="outline" size="icon" disabled={end===phase.end} aria-label={tr("Tuần sau","Next week","翌週")} onClick={()=>choose(Math.min(selected+7*day,phase.end))}><ChevronRight/></Button>
          </div>
        </div>
      </CardHeader>
  );
}
