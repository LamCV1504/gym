"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect,useState } from "react";
import { useClasses } from "../classes/hooks/use-classes";
import { midnight } from "../classes/schedule";
import { workoutApi, type Journal } from "./model";

export function useJournal(home=false){
  const {key,now,tr,locale}=useClasses();
  const id=key.replace(":classes:",":workout:");
  const client=useQueryClient();
  const queryKey=["workout",id];
  const {data,error}=useQuery({queryKey,enabled:!!id,queryFn:()=>workoutApi.get(id)});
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
