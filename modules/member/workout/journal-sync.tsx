"use client";
import { useConfirmation } from "@/components/ui/form-feedback";
import {useEffect,useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Card,CardContent,CardDescription} from "@/components/ui/card";
import {useClasses} from "../classes/hooks/use-classes";
import {workoutApi,type Journal} from "./model";

const url="/api/workout";
type Link={code:string;revision:string};
async function digest(content:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(content));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}

export function JournalSync({id,data,home}:{id:string;data:Journal;home:boolean}){
  const ask = useConfirmation();
  const {tr}=useClasses();
  const client=useQueryClient();
  const key=id+":sync";
  const account=id.split(":").at(-1)??"";
  const personal=account.startsWith("member-");
  const [link,setLink]=useState<Link|null>(()=>JSON.parse(localStorage.getItem(key)??"null"));
  const [state,setState]=useState<"idle"|"busy"|"error"|"conflict"|"ok">("idle");
  const [retry,refresh]=useState(0);
  const [open,toggle]=useState(false);
  const [code,enter]=useState("");
  useEffect(()=>{
    function reload(e:StorageEvent){
      if(e.key===key||e.key===null)setLink(JSON.parse(localStorage.getItem(key)??"null"));
    }
    window.addEventListener("storage",reload);
    return ()=>window.removeEventListener("storage",reload);
  },[key]);
  useEffect(()=>{
    if(!link&&!personal)return;
    const {code,revision}=link??{code:"",revision:""};
    let stopped=false;
    let timer:number;
    async function sync(){
      try{
        const content=JSON.stringify(data);
        const local=await digest(content);
        if(stopped)return;
        const dirty=!!revision&&local!==revision;
        const auth:Record<string,string>=personal?{"X-Member-Id":account}:{Authorization:"Bearer "+code};
        let response=await fetch(url,{
          method:dirty?"PUT":"GET",cache:"no-store",
          headers:{...auth,...(dirty?{"Content-Type":"application/json","If-Match":revision}:{"If-None-Match":revision})},
          body:dirty?content:undefined
        });
        if(!stopped&&personal&&!link&&response.status===404){
          response=await fetch(url,{method:"POST",headers:{...auth,"Content-Type":"application/json"},body:content});
        }
        if(stopped&&!dirty)return;
        if(response.status===409){if(!stopped)setState("conflict");return}
        if(response.status!==304){
          if(!response.ok)throw Error();
          const remote=await response.json();
          if((stopped&&!dirty)||localStorage.getItem(key)!==(link?JSON.stringify(link):null))return;
          if(!dirty&&remote.content!==undefined){
            if(!link&&localStorage.getItem(id)&&remote.revision!==local){
              setState("conflict");return;
            }
            const next=JSON.parse(remote.content);
            client.setQueryData(["workout",id],workoutApi.save(id,data,next));
          }
          const updated={code,revision:remote.revision};
          localStorage.setItem(key,JSON.stringify(updated));
          setLink(updated);
          if(stopped)return;
        }
        setState("ok");
      }catch{if(!stopped)setState("error")}
      if(!stopped)timer=window.setTimeout(sync,15000);
    }
    function resume(){
      if(document.visibilityState==="visible"){
        const stored=localStorage.getItem(key);
        if(stored!==JSON.stringify(link))setLink(JSON.parse(stored??"null"));
        else refresh(n=>n+1);
      }
    }
    document.addEventListener("visibilitychange",resume);
    timer=window.setTimeout(sync,500);
    return ()=>{stopped=true;window.clearTimeout(timer);document.removeEventListener("visibilitychange",resume)};
  },[link,data,client,key,id,retry,personal,account]);

  async function connect(create:boolean){
    setState("busy");
    try{
      if(!crypto.subtle)throw Error();
      const content=JSON.stringify(data);
      const response=await fetch(url,create?{method:"POST",headers:{"Content-Type":"application/json"},body:content}:
        {headers:personal?{"X-Member-Id":account}:{Authorization:"Bearer "+code},cache:"no-store"});
      if(!response.ok)throw Error();
      const remote=await response.json();
      if(!create&&content!==remote.content){
        if(localStorage.getItem(id)&&!await ask(tr("Thay nhật ký trên thiết bị bằng bản máy chủ? Bản hiện tại sẽ được sao lưu trên thiết bị.","Replace local journal with server copy? The local version will be backed up.","端末の記録をバックアップして置き換えますか？")))return setState("idle");
        localStorage.setItem(key+":backup:"+Date.now(),content);
        client.setQueryData(["workout",id],workoutApi.save(id,data,JSON.parse(remote.content)));
      }
      const updated={code:create?remote.code:code,revision:remote.revision};
      localStorage.setItem(key,JSON.stringify(updated));
      setLink(updated);enter("");setState("ok");
    }catch{setState("error")}
  }
  const conflict=state==="conflict";
  if(personal){
    if(!conflict&&state!=="error")return null;
    return <Card size="sm"><CardContent className="space-y-2">
      <CardDescription role="alert">{conflict?tr("Nhật ký khác với máy chủ. Cả hai bản được giữ lại.","Both copies kept after a conflict.","両方の記録を保持しました。"):tr("Chưa đồng bộ với tài khoản.","Account sync pending.","未同期です。")}</CardDescription>
      <Button variant="outline" onClick={()=>refresh(n=>n+1)}>{tr("Thử lại","Retry","再試行")}</Button>
      {conflict&&<Button variant="secondary" onClick={()=>connect(false)}>{tr("Dùng bản máy chủ","Use server copy","サーバー版を使用")}</Button>}
    </CardContent></Card>;
  }
  if(!home&&!link)return null;
  if(home&&state!=="error"&&!conflict)return null;
  return <div className="space-y-2">
    <Button variant="ghost" size="sm" aria-expanded={open} onClick={()=>toggle(!open)}>
      {link?tr("Đồng bộ nhật ký","Journal sync","同期"):tr("Kết nối thiết bị","Connect devices","端末を接続")}
    </Button>
    {state==="error"&&<p role="alert">{tr("Chưa đồng bộ. Kiểm tra kết nối, HTTPS và mã ghép nối.","Not synced. Check connection, HTTPS and code.","接続とコードを確認してください。")}</p>}
    {conflict&&<p role="alert">{tr("Hai bản đã thay đổi. Đã dừng đồng bộ để giữ cả hai bản.","Both copies changed. Sync paused to preserve both.","両方の変更を保持するため同期を停止しました。")}</p>}
    {open&&<Card size="sm"><CardContent className="space-y-4">
      <CardDescription>{tr("Mã riêng cho phép đọc và sửa nhật ký. Chỉ nhập trên thiết bị của bạn. Ảnh không đồng bộ.","The private code grants read and write access. Only use on your devices. Photos stay local.","コードで閲覧・編集できます。写真は同期されません。")}</CardDescription>
      {link?<><Input readOnly aria-label={tr("Mã riêng","Private code","コード")} value={link.code} onFocus={e=>e.target.select()}/>
        {state==="ok"&&<CardDescription role="status">{tr("Lần đồng bộ gần nhất thành công.","Last sync successful.","同期しました。")}</CardDescription>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={()=>refresh(n=>n+1)}>{tr("Kiểm tra lại","Check again","再確認")}</Button>
          <Button variant="secondary" onClick={async ()=>{
            if(!await ask(tr("Đã lưu mã riêng? Ngắt kết nối sẽ giữ nhật ký trên thiết bị.","Saved your code? Disconnecting keeps local entries.","コードを保存しましたか？")))return;
            localStorage.removeItem(key);setLink(null);setState("idle");
          }}>{tr("Ngắt kết nối","Disconnect","切断")}</Button>
        </div></>:<>
        <Button disabled={state==="busy"} onClick={()=>connect(true)}>{tr("Lưu nhật ký lên máy chủ","Upload journal","記録をアップロード")}</Button>
        <Input type="password" autoComplete="off" placeholder={tr("Mã từ thiết bị khác","Code from another device","他の端末のコード")} value={code} onChange={e=>enter(e.target.value.trim())}/>
        <Button variant="outline" disabled={state==="busy"||!/^[a-f0-9]{64}$/.test(code)} onClick={()=>connect(false)}>{tr("Ghép nối","Pair device","接続")}</Button>
      </>}
    </CardContent></Card>}
  </div>;
}
