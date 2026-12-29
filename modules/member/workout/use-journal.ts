"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect,useState } from "react";
import { useClasses } from "../classes/hooks/use-classes";
import {demoJournal} from "./demo";
import { midnight } from "../classes/schedule";
import { workoutApi, type Journal } from "./model";

async function loadDemoJournal(): Promise<Journal> {
  const response = await fetch("/api/portfolio/workout", {cache:"no-store"});
  if (!response.ok) throw new Error("Demo workout unavailable");
  return response.json();
}

export function useJournal(home=false){
  const {key,now,tr,locale}=useClasses();
  const id=key.replace(":classes:",":workout:");
  const client=useQueryClient();
  const preview=id==="faliz:workout:v1:showcase";
  const today=midnight(now);
  const queryKey=preview?["preview",id,today]:["workout",id];
  const {data,error}=useQuery({
    queryKey,
    enabled:!!id && (!preview || !!now),
    staleTime:preview ? Infinity : 0,
    queryFn:()=>{
      if(preview)return demoJournal(today);
      if(id.startsWith("faliz:workout:v1:showcase-"))return loadDemoJournal();
      return workoutApi.get(id);
    },
  });
  useEffect(()=>{
    if(!id)return;
    function sync(event:StorageEvent){
      if(event.storageArea===localStorage&&(event.key===id||event.key===null)){
        void client.invalidateQueries({queryKey:["workout",id]});
      }
    }
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[client,id]);
  const [failed,fail]=useState(false);
  function save(next:Journal,date?:number){
    if(!data)return false;
    if(preview){client.setQueryData(queryKey,next);return true;}
    try{
      client.setQueryData(queryKey,workoutApi.save(id,data,next,date,home));
      fail(false);
      return true;
    }catch{
      fail(true);
      client.invalidateQueries({queryKey});
      return false;
    }
  }
  return {id,now,today:midnight(now),tr,locale,data,error,failed,save};
}

export type Save = ReturnType<typeof useJournal>["save"];
