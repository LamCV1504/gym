export function seedDemo() {
  const key = 'faliz:workout:v1:showcase'
  if (localStorage.getItem(key)) return
  const day = 86400000
  const today = Math.floor((Date.now()+25200000)/day)*day-25200000
  const start = today - 53*day
  const baseline = {weight:74,muscle:30,fat:24,waist:88}
  const target = {weight:69,muscle:33,fat:16,waist:78}
  const goal = {name:'Build Muscle & Lose Fat',start,end:start+83*day,baseline,target}
  const lifts = {
    push:[['Bench Press',60,8],['Incline Dumbbell Press',22,10],['Shoulder Press',18,10],['Lateral Raise',8,12],['Triceps Pushdown',25,12]],
    pull:[['Lat Pulldown',45,10],['Seated Cable Row',42,10],['Dumbbell Row',22,10],['Face Pull',15,12],['Biceps Curl',12,12]],
    legs:[['Squat',70,8],['Leg Press',110,10],['Lunges',18,10],['Leg Curl',32,12],['Calf Raise',50,12]],
    rest:[]
  }
  const splits=['legs','pull','rest','legs','push','rest','rest']
  const week=splits.map(split=>lifts[split].flatMap(([name,kg,reps])=>
    Array.from({length:3},()=>({name,kg,reps,rest:90,done:false}))))
  const schedule=n=>week.map(rows=>rows.length?n:0)
  const phases=['Foundation','Build Muscle','Fat Loss'].map((name,i)=>({
    goal:name,start:start+i*28*day,end:start+(i*28+27)*day,week,splits,
    frequency:4,adherence:90,cardio:80,exercise:'Squat',record:75,
    weight:[72,71,69][i],muscle:31+i,fat:[21,19,16][i],
    targets:{training:{protein:150,carbs:260-i*15,fat:70},rest:{protein:145,carbs:200-i*10,fat:65},
      habits:{sleep:8,steps:10000,water:2.5,mobility:15},burn:schedule(420),duration:schedule(65),aerobic:schedule(20),increase:1}
  }))
  const logs={}, body={[start]:baseline,[today]:{weight:70.72,muscle:32,fat:18.4,waist:81}}
  for(let i=-27;i<=53;i++){
    const date=start+i*day
    const index=(i+28)%7
    if([-26,-19,-16,-12,-9,-4,2,13,16,20,33,34,41,48,51].includes(i)){
      logs[date]={rows:[],minutes:30,cardio:30,burned:185,finished:true}
    }else if(week[index].length && ![-21,-11,8,14,25,28,39,49].includes(i)){
      const rows=week[index].map(row=>({...row,kg:row.kg+Math.floor((i+28)%28/7),done:true}))
      logs[date]={rows,minutes:60+(i+28)%12,cardio:20,burned:265+(i+28)*43%280,finished:true}
    }
  }
  const meals={[today]:[
    {slot:'0',name:'Oats and eggs',protein:32,carbs:56,fat:15},
    {slot:'1',name:'Chicken rice bowl',protein:48,carbs:81,fat:18},
    {slot:'2',name:'Salmon and vegetables',protein:46,carbs:57,fat:24}
  ]}
  const habits={[today]:{sleep:7.5,water:2.1,steps:8650,mobility:12}}
  localStorage.setItem(key,JSON.stringify({goal,phases,body,logs,meals,habits}))
}
