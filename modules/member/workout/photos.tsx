"use client";
import { useConfirmation } from "@/components/ui/form-feedback";
import { useEffect,useRef,useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card,CardAction,CardContent,CardHeader,CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-time-picker";
import { iso,type Phase,type Body } from "./model";
import { useJournal } from "./use-journal";
import { heading } from "./goal-charts";
import { CardDescription } from "@/components/ui/card";
import { InBodyComparison } from "./phase-body";
import { InBodyReview } from "./inbody-review";
import type { MeasurementSave } from "./measurement-form";
import { Check, ImagePlus, Plus, ScanLine, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";

type Photo={key:string;date:string;kind:string;file:File;body?:Body;phaseStart?:number};

function database(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open("faliz-progress",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("photos",{keyPath:"key"});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
export function Photos({activePhase,phases,today,save}:{save:MeasurementSave;activePhase?:Phase;phases:Phase[];today:number}){
  const ask = useConfirmation();
  const {id,tr}=useJournal();
  const prefix=id+":";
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
  // Older photos only store the phase start in the IndexedDB key.
  function phaseLabel(photo:Photo){
    const start=photo.phaseStart ?? Number(photo.key.slice(prefix.length).split(":")[0]);
    if(!Number.isFinite(start))return tr("Chưa có giai đoạn","No phase","フェーズなし");
    return phases.find(phase=>phase.start===start)?.goal ?? "Phase · "+iso(start);
  }
  const input = useRef<HTMLInputElement>(null);
  const latest = iso(today);
  const earliest = "1900-01-01";
  const [date,setDate] = useState(latest);
  const [scan,setScan]=useState<Photo>();
  const [busy,setBusy] = useState(false);
  const [selected,select] = useState<string[]>([]);
  const [preview,show] = useState<string[]>([]);

  async function write(change:(store:IDBObjectStore)=>void){
    setBusy(true);
    try {
      const db=await database();
      try {
        await new Promise<void>((resolve,reject)=>{
          const tx=db.transaction("photos","readwrite");
          tx.oncomplete=()=>resolve();
          tx.onabort=()=>reject(tx.error);
          try { change(tx.objectStore("photos")); }
          catch(error){ tx.abort(); reject(error); }
        });
      } finally { db.close(); }
      fail(false);
      refresh(n=>n+1);
      return true;
    } catch { fail(true); return false; }
    finally { setBusy(false); }
  }

  function add(files:File[]){
    if(!files.length || busy)return;
    if(date<earliest || date>latest || files.some(file=>!/^image\/(jpeg|png|webp)$/.test(file.type))){
      fail(true);
      return;
    }
    const batch=prefix+(activePhase?.start??"unassigned")+":"+date+":"+kind+":"+Date.now()+":"+crypto.getRandomValues(new Uint32Array(4)).join("-");
    const additions=files.map((file,i):Photo=>({
      key:batch+":"+String(i).padStart(6,"0"),date,kind,file,phaseStart:activePhase?.start,
    }));
    void write(store=>additions.forEach(photo=>store.add(photo))).then(saved=>{
      if(saved && kind==="InBody" && additions.length===1)setScan(additions[0]);
    });
  }

  async function saveReport(time:number, body:Body){
    if(!scan || busy || !await save(time,body))return false;
    const {key,kind,file,phaseStart}=scan;
    const report:Photo={key,kind,file,phaseStart,date:iso(time),body};
    return write(store=>store.put(report));
  }

  const inBody=kind==="InBody";
  const kinds=["InBody",tr("Trước","Front","正面"),tr("Bên","Side","横"),tr("Sau","Back","背面")];
  const label=kind==="InBody"?kind:kinds[Number(kind)];
  const available=photos.filter(p=>p.kind===kind && p.key.startsWith(prefix) && p.date<=latest)
    .sort((a,b)=>a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
  const viewing=available.filter(p=>preview.includes(p.key));
  const addLabel=tr("Thêm ảnh","Add photos","写真を追加");
  const compare=tr("So sánh","Compare","比較");
  const comparing=viewing.length>=2;
  const remove=tr("Xóa ảnh","Delete photo","写真を削除");
  const pick=tr("Chọn để so sánh","Select to compare","比較する写真を選択");

  return <Card>
    <CardHeader>
      <CardTitle className={heading}>InBody &amp; Photos</CardTitle>
      <CardDescription>{tr("Ảnh chỉ lưu trên thiết bị này","Photos stored on this device only","写真はこの端末のみ")}</CardDescription>
      <CardAction>
        <Button variant="outline" disabled={selected.length<2} onClick={()=>show(selected)}>
          {compare}{selected.length>0 && ` (${selected.length})`}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {kinds.map((name,i)=>{
            const value=i?String(i):"InBody";
            return <Button key={value} aria-pressed={kind===value} variant={kind===value?"default":"outline"}
              onClick={()=>{choose(value); select([]); show([]); fail(false)}}>{name}</Button>;
          })}
        </div>
        <div className="flex min-w-0 flex-wrap items-end gap-2">
          <div className="min-w-0">
            <DatePicker aria-label={tr("Ngày chụp","Photo date","撮影日")}
              value={date} required min={earliest} max={latest} onValueChange={setDate}/>
          </div>
          <input hidden ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp"
            onChange={event=>{
              add(Array.from(event.currentTarget.files??[]));
              event.currentTarget.value="";
            }}/>
          <Button type="button" disabled={busy} onClick={()=>input.current?.click()}>
            <Plus aria-hidden/>{addLabel}
          </Button>
        </div>
      </div>
      {failed && <p role="alert">{tr("Kiểm tra định dạng ảnh và bộ nhớ","Check file format and storage","画像と容量を確認")}</p>}
      {!available.length && <button type="button" disabled={busy} onClick={()=>input.current?.click()}
            className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 text-sm hover:bg-primary/10">
            <ImagePlus className="size-8 text-primary-text"/>
            <span>{addLabel} · {label}</span>
            <span className="text-xs text-muted-foreground">JPG · PNG · WebP</span>
          </button>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3" aria-busy={busy}>
        {available.slice().reverse().map(p=>{
          const checked=selected.includes(p.key);
          return <div key={p.key} className={`relative overflow-hidden rounded-xl border bg-muted/30 ${checked?"border-primary":"border-border"}`}>
            <button type="button" className="relative block aspect-[4/5] w-full cursor-zoom-in bg-black/10"
              onClick={()=>show([p.key])}>
              <Image unoptimized fill src={p.url} className="object-contain" alt={label+" · "+p.date+" · "+p.file.name}/>
            </button>
            {available.length>=2 && <button type="button" aria-pressed={checked} aria-label={pick+" · "+p.date+" · "+p.file.name}
              disabled={!inBody && !checked && selected.length>=2}
              onClick={()=>select(checked?selected.filter(key=>key!==p.key):[...selected,p.key])}
              className="absolute left-2 top-2 grid size-8 place-items-center rounded-full border-2 border-white bg-black/60 text-white shadow-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-40">
              {checked && <Check size={18}/>}
            </button>}
            <div className="flex items-center justify-between gap-1 px-3 py-2">
              <time className="text-sm tabular-nums">{p.date}</time>
              <Button size="icon" variant="ghost" aria-label={remove+" · "+p.date+" · "+p.file.name}
                disabled={busy} onClick={async ()=>{
                  if(await ask(tr("Xóa ảnh?","Delete photo?","削除？"))){
                    select(keys=>keys.filter(key=>key!==p.key));
                    void write(store=>store.delete(p.key));
                  }
                }}><Trash2 size={16}/></Button>
            </div>
            {inBody && <p className="px-3 pb-1 text-xs font-medium text-primary-text">{phaseLabel(p)}</p>}
            {inBody && <p className="px-3 pb-2 text-xs text-muted-foreground">{p.body
              ? `${p.body.weight} kg · ${p.body.fat}% · ${p.body.muscle} kg`
              : tr("Chưa xác nhận số đo","Readings not confirmed","測定値未確認")}</p>}
            {inBody && <Button variant="outline" className="mb-2 ml-2" size="sm"
              onClick={()=>setScan(p)}>
              <ScanLine/>{tr("Đọc số đo","Scan readings","読み取る")}
            </Button>}
          </div>;
        })}
      </div>
      {scan && <InBodyReview file={scan.file} date={scan.date} min={earliest} max={latest} save={saveReport} close={()=>setScan(undefined)}/>}
      <Dialog open={viewing.length>0} onOpenChange={open=>{if(!open)show([])}}>
        <DialogContent className="inset-0 m-auto h-fit max-h-[94dvh] w-[94vw] max-w-6xl space-y-4 rounded-2xl p-4">
          <DialogHeader title={comparing?compare+" · "+label:label}
            closeLabel={tr("Đóng","Close","閉じる")} onClose={()=>show([])}/>
          {inBody && comparing && <InBodyComparison reports={viewing}/>}
          <div className={`grid gap-3 ${comparing?"sm:grid-cols-2":""} ${viewing.length>2?"lg:grid-cols-3":""}`}>
            {viewing.map((p,index)=><figure key={p.key} className="min-w-0 space-y-2">
              <figcaption className="text-center text-sm">{comparing && `#${index+1} · `}{p.date}{inBody && " · "+phaseLabel(p)}</figcaption>
              <a href={p.url} target="_blank" rel="noreferrer" className={inBody && comparing?"relative block h-72":"relative block h-[70dvh]"}>
                <Image unoptimized fill src={p.url} className="object-contain" alt={label+" · "+p.date+" · "+p.file.name}/>
              </a>
            </figure>)}
          </div>
        </DialogContent>
      </Dialog>
    </CardContent>
  </Card>;
}
