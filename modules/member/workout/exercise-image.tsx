"use client";

import { useState } from "react";
import Image from "next/image";
import { Dumbbell } from "lucide-react";
import { getThumbnail } from "@/lib/utils";
import { exercises } from "../explore/data/mockData";
import { ExerciseThumbnail, type ExerciseKey } from "../home/components/ExerciseThumbnail";

const thumbnails = new Map<string, ExerciseKey>([
  ["deadlift","deadlift"], ["romanian deadlift","deadlift"],
  ["squat", "squat"], ["leg press", "legPress"], ["lunges", "lunges"],
  ["leg curl", "legCurl"], ["calf raise", "calfRaise"], ["hip thrust", "hipThrust"],
  ["bench press","benchPress"], ["incline dumbbell press","inclinePress"],
  ["shoulder press","shoulderPress"], ["lateral raise","lateralRaise"],
  ["triceps pushdown","pushdown"], ["lat pulldown","pulldown"],
  ["seated cable row","cableRow"], ["dumbbell row","row"],
  ["face pull","facePull"], ["biceps curl","curl"],
  ["plank", "plank"],
]);


const videos = new Map(exercises.map(item=>[item.name.toLowerCase(),item.youtubeId]));

export function ExerciseImage({name}:{name:string}) {
  const key=name.trim().toLowerCase();
  const pose=thumbnails.get(key);
  const video=videos.get(key);
  const [failed,setFailed]=useState("");
  if(pose)return <ExerciseThumbnail name={pose}/>;
  if(video && failed!==video)return <Image unoptimized src={getThumbnail(video)} alt="" width={60} height={60}
    className="size-12 shrink-0 rounded-lg object-cover sm:size-15" onError={()=>setFailed(video)}/>;
  return <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-background/45 text-primary-text sm:size-15">
    <Dumbbell aria-hidden/>
  </span>;
}
