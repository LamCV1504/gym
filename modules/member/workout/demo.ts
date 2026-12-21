import { day } from "../classes/schedule";
import { days, plan, type Journal, type Phase } from "./model";

export function demoJournal(today:number):Journal {
  const start=today-53*day;
  const baseline={weight:74,muscle:30,fat:24,waist:88};
  const target={weight:69,muscle:33,fat:16,waist:78};
  const phases:Phase[]=["Foundation","Build Muscle","Fat Loss"].map((goal,i)=>{
    const week=["Squat","Bench Press","","Deadlift","","Hip Thrust",""].map((name,k)=>
      name?Array.from({length:4},()=>({name,kg:40+i*5+k*2,reps:10,rest:90,done:false})):[]);
    const session=(n:number)=>week.map(rows=>rows.length?n:0);
    return {goal,start:start+i*28*day,end:start+(i*28+27)*day,week,
      weight:[72,71,69][i],muscle:31+i,fat:[21,19,16][i],frequency:4,adherence:90,
      cardio:80,exercise:"Squat",record:50+i*5,
      targets:{training:{protein:150,carbs:260-i*15,fat:70},rest:{protein:145,carbs:200-i*10,fat:65},
        habits:{sleep:8,steps:10000,water:2.5,mobility:15},burn:session(420),duration:session(65),aerobic:session(20),increase:1}};
  });
  const journal:Journal={goal:{name:"Build Muscle & Lose Fat",start,end:phases[2].end,baseline,target},
    phases,body:{},logs:{},meals:{},habits:{}};
  for(const [i,d] of days(start,today).entries()){
    const phase=phases[Math.floor(i/28)];
    const rows=plan(phase,d);
    if(rows.length&&i%11!==3&&i!==21){
      journal.logs[d]={rows:rows.map(row=>({...row,done:true})),minutes:60+i%12,cardio:20,burned:380+i%9*10,finished:true};
    }
    const macros=phase.targets![rows.length?"training":"rest"];
    journal.meals![d]=[{slot:"0",name:"Oats & eggs",protein:35,carbs:55,fat:16},
      {slot:"1",name:"Chicken & rice",protein:50,carbs:80,fat:18},
      {slot:"2",name:"Salmon & vegetables",protein:macros.protein-85-i%6*7,carbs:macros.carbs-135-i%5*14,fat:macros.fat-34+i%4*6}];
    journal.habits![d]={sleep:6+i%4,water:1.5+i%4*0.5,steps:6800+i%7*750,mobility:5+i%3*5};
    if(i%7===0||d===today){
      const n=i/53,round=(v:number)=>Math.round(v*10)/10;
      journal.body[d]={weight:round(74-3.4*n+0.3*Math.sin(i)),muscle:round(30+2*n),fat:round(24-5.6*n),waist:round(88-7*n)};
    }
  }
  const previous={...phases[0],goal:"Strength Basics",start:start-28*day,end:start-day};
  journal.phases.unshift(previous);
  const before={weight:76,muscle:29,fat:26,waist:91};
  journal.body[previous.start]=before;
  journal.body[previous.end]=baseline;
  journal.history=[{goal:{name:"Back to Fitness",start:previous.start,end:previous.end,baseline:before,target:baseline},starts:[previous.start],closed:previous.end}];
  const next=start+84*day;
  journal.goalDraft={name:"Lean Bulk",start:next,end:next+55*day,baseline:target,target:{...target,muscle:35,weight:72}};
  journal.draft={...phases[1],goal:"Strength & Volume",start:next,end:next+27*day};
  return journal;
}
