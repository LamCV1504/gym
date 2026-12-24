"use client";
import { useConfirmation } from "@/components/ui/form-feedback";
import { useEffect,useRef,useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardHeader,CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { iso,type Phase } from "./model";
import { useJournal } from "./use-journal";
import { useComparison } from "./phase-body";
import { heading } from "./goal-charts";
import { CardDescription } from "@/components/ui/card";
import { Field } from "./fields";
import {EmptyArt} from "@/components/common/empty-art";

type Photo={key:string;date:string;kind:string;file:File};

function PhotoPicker({ id, label }: { id?: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [filename, setFilename] = useState("");
  return <>
    <Input ref={input} className="sr-only" tabIndex={-1} type="file" accept="image/jpeg,image/png,image/webp"
      name="photo" required onChange={e=>setFilename(e.target.files?.[0]?.name ?? "")} />
    <Button id={id} type="button" variant="outline" className="w-full min-w-0 justify-start"
      onClick={()=>input.current?.click()}>
      <span className="truncate">{filename || label}</span>
    </Button>
  </>;
}
function database(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open("faliz-progress",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("photos",{keyPath:"key"});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
export function Photos({phase,today,readOnly=false}:{phase:Phase;today:number;readOnly?:boolean}){
  const ask = useConfirmation();
  const {id,tr}=useJournal();
  const prefix=id+":"+phase.start+":";
  const [photos,set]=useState<(Photo&{url:string})[]>([]);
  const [failed,fail]=useState(false);
  const [version,refresh]=useState(0);
  const [kind,choose]=useState("InBody");
  useEffect(()=>{
    let live=true;
    const urls:string[]=[];
    database().then(db=>{
      const req=db.transaction("photos").objectStore("photos").getAll(IDBKeyRange.bound(prefix,prefix+"\uffff"));
      req.onsuccess=()=>{if(live)set(req.result.map((photo:Photo)=>{
        const url=URL.createObjectURL(photo.file);urls.push(url);return {...photo,url};
      }))};
      req.onerror=()=>{if(live)fail(true)};
      db.close();
    }).catch(()=>{if(live)fail(true)});
    return ()=>{live=false;urls.forEach(url=>URL.revokeObjectURL(url))};
  },[prefix,version]);
  async function write(key:string,photo?:Photo){
    try{
      const db=await database();
      const tx=db.transaction("photos","readwrite");
      const store=tx.objectStore("photos");
      tx.oncomplete=()=>{fail(false);refresh(n=>n+1)};
      tx.onabort=()=>fail(true);
      if(photo)store.put(photo);else store.delete(key);
      db.close();
    }catch{fail(true)}
  }
  const kinds=["InBody",tr("Trước","Front","正面"),tr("Bên","Side","横"),tr("Sau","Back","背面")];
  const available=photos.filter(p=>p.kind===kind&&p.key.startsWith(prefix)&&p.date<=iso(Math.min(today,phase.end)));
  const {first,last,controls}=useComparison(available.map(p=>p.date));
  if(today<phase.start)return null;
  return <Card><CardHeader><CardTitle className={heading}>{tr("So sánh ảnh","Compare photos","写真比較")}</CardTitle>
    <CardDescription>{tr("Ảnh chỉ lưu trên thiết bị này","Photos stored on this device only","写真はこの端末のみ")}</CardDescription></CardHeader>
    <CardContent className="space-y-4">
    <div className="flex flex-wrap items-center gap-2">
    {kinds.map((label,i)=><Button key={i} variant={kind===(i?String(i):label)?"default":"outline"} onClick={()=>choose(i?String(i):label)}>{label}</Button>)}
    </div>
    {controls}
    {!available.length&&<EmptyArt text={tr("Chưa có ảnh ở góc này","No photos for this view","写真なし")}/>}
    <div className="grid gap-3 sm:grid-cols-2">
      {available.filter(p=>p.date===first||p.date===last).map(p=><div key={p.key} className="space-y-2">
        <CardDescription>{p.date}</CardDescription>
        <a href={p.url} target="_blank" rel="noreferrer"><Image unoptimized src={p.url} width={480} height={640} alt={kind==="InBody"?"InBody "+p.date:kinds[Number(kind)]+" "+p.date}/></a>
        {!readOnly&&<Button variant="outline" onClick={async ()=>{if(await ask(tr("Xóa ảnh?","Delete photo?","削除？")))void write(p.key)}}>{tr("Xóa","Delete","削除")}</Button>}
      </div>)}
    </div>
    {!readOnly&&<form key={kind} className="space-y-4" onSubmit={async e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget),date=String(f.get("date")),file=f.get("photo");
      const key=prefix+date+":"+kind;
      if(!(file instanceof File)||!/^image\/(jpeg|png|webp)$/.test(file.type)){fail(true);return}
      if(photos.some(p=>p.key===key)&&!await ask(tr("Thay ảnh?","Replace photo?","変更？")))return;
      void write(key,{key,date,kind,file});
    }}>
      <Field>{tr("Ngày chụp","Photo date","撮影日")}<DatePicker name="date" required min={iso(phase.start)} max={iso(Math.min(today,phase.end))} defaultValue={iso(Math.min(today,phase.end))}/></Field>
      <Field>{tr("Ảnh","Photo","写真")}<PhotoPicker label={tr("Chọn ảnh","Choose photo","写真を選択")}/></Field>
      <Button type="submit">{tr("Lưu ảnh","Save photo","保存")}</Button>
    </form>}
    {failed&&<p role="alert">{tr("Kiểm tra định dạng ảnh và bộ nhớ","Check file format and storage","画像と容量を確認")}</p>}
    </CardContent></Card>;
}
