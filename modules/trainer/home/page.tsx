"use client";

import {TrainerPlans} from "@/modules/member/workout/coaching-panel";
import { useConfirmation } from "@/components/ui/form-feedback";

import { services, type ScheduleCommand } from "@/modules/member/classes/manage";
import { branches, hour, type Session } from "@/modules/member/classes/schedule";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { membershipApi } from "@/modules/member/membership/api";
import { canAttend, demoMember, demoTrainer, type AttendanceCommand } from "@/modules/member/classes/attendance";
import { useClasses } from "@/modules/member/classes/hooks/use-classes";
import { day, format, midnight, sessions, timeRange } from "@/modules/member/classes/schedule";
import { lookup } from "@/modules/member/classes/booking";



export function ClientPlans(){
  return <section className="mx-auto max-w-4xl space-y-4 pb-12">
    <TrainerPlans/>

  </section>
}

export function DemoAttendance({attendance=false, overview=false}:{attendance?:boolean;overview?:boolean}) {
  const ask = useConfirmation();
  const { tr, now, locale } = useClasses();
  const [editing,edit] = useState<Session | "new" | null>(null);
  const [service,setService] = useState(services[0]);
  const [offset, setOffset] = useState(0);
  const [roster, setRoster] = useState(attendance);
  const [code,setCode] = useState("");
  const client = useQueryClient();
  const queryKey = ["membership",demoMember];
  const { data:a, isError } = useQuery({queryKey,queryFn:()=>membershipApi.get(demoMember),refetchInterval:10000});
  const save = useMutation({
    mutationFn:(cmd:AttendanceCommand | ScheduleCommand)=>membershipApi.execute(demoMember,a!.revision,cmd),
    onSuccess:data=>{client.setQueryData(queryKey,data);setCode("");edit(null);},
    onError:()=>client.invalidateQueries({queryKey}),
  });
  if (isError) return <p role="alert">{tr("Không tải được lịch","Schedule unavailable","読み込み失敗")}</p>;
  if (!a || !now) return <Skeleton className="h-48"/>;
  const date = midnight(now)+offset*day;
  const booked = Object.keys(a.bookings).sort().flatMap(id=>lookup(id,a) ?? []);
  const items = (roster ? booked : sessions(date,a.changes)).filter(s=>s.trainer===demoTrainer);
  if(overview)return <div className="space-y-3">{!items.length && <p>No classes today.</p>}{items.map(s=><Card className="p-4" key={s.id}><strong>{timeRange(s)} ? {s.name}</strong>{s.branch} ? {s.room}</Card>)}</div>;
  const current = editing && editing !== "new" ? editing : null;
  const locked = !!current && !!(a.bookings[current.id] || a.waiting?.[current.id]);
  const stamp = (time:number)=>format(time,locale,{dateStyle:"medium"});
  return <section className="mx-auto max-w-4xl space-y-4 pb-12">

    <h1 className="sr-only">{demoTrainer} · {tr("Điểm danh","Attendance","出欠")}</h1>
    <p className="text-sm text-muted-foreground">{tr("Demo · Chỉ dữ liệu hội viên trên thiết bị này. Xác nhận vắng hoặc PT hủy sẽ hoàn lượt.","Demo · Local member only. Absence or trainer cancellation releases the credit.","デモ・欠席、取消で利用枠を返却")}</p>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant={roster?"default":"outline"} onClick={()=>{edit(null);setRoster(true);}}>{tr("Đã đăng ký","Bookings","予約")}</Button>
      <Button variant={!roster?"default":"outline"} onClick={()=>setRoster(false)}>{tr("Lịch dạy","Schedule","予定")}</Button>
      {!roster && <>
        <Button variant="outline" disabled={!!editing} onClick={()=>setOffset(offset-1)}>←</Button>
        {stamp(date)}
        <Button variant="outline" disabled={!!editing} onClick={()=>setOffset(offset+1)}>→</Button>
      </>}
    </div>
    {!roster && !editing && date >= midnight(now) && <Button onClick={()=>{edit("new");setService("PT 1:1");}}>
      + {tr("Tạo lớp / Mở giờ PT","New class / PT slot","クラス・PT枠を追加")}
    </Button>}
    {editing && <Card className="p-5">
      <form key={editing === "new" ? date : editing.id} className="grid gap-4 sm:grid-cols-2" onSubmit={e=>{
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const [h,m] = String(data.get("time")).split(":").map(Number);
        save.mutate({schedule:"save",target:current?.id,service,
          start:locked ? current!.start : date+h*hour+m*60000,
          branch:locked ? current!.branch : String(data.get("branch")),
          capacity:service==="PT 1:1" ? 1 : Number(data.get("capacity"))});
      }}>
        <strong className="sm:col-span-2">{stamp(date)} · 60 min · GMT+7</strong>
        <label>{tr("Dịch vụ","Service","サービス")}
          <Select disabled={locked} value={service} onValueChange={v=>{if(v) setService(v)}}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {services.map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
        <label>{tr("Chi nhánh","Branch","店舗")}
          <Select disabled={locked} name="branch" defaultValue={current?.branch ?? branches[0]}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {branches.map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
        <label>{tr("Giờ bắt đầu","Start","開始")}<TimePicker name="time" max="23:00" disabled={locked} defaultValue={current ? timeRange(current).slice(0,5) : "09:00"}/></label>
        <label>{tr("Sức chứa","Capacity","定員")}<Input key={service} name="capacity" type="number" required min={1} disabled={service==="PT 1:1"} defaultValue={service==="PT 1:1"?1:current?.remaining || 6}/></label>
        {locked && <p className="sm:col-span-2">{tr("Đã có đăng ký, chỉ sửa sức chứa.","Reserved: capacity only.","予約済み：定員のみ変更可能")}</p>}
        <Button type="submit" disabled={save.isPending}>{tr("Lưu lịch","Save","保存")}</Button>
        <Button type="button" variant="outline" onClick={()=>edit(null)}>{tr("Đóng","Close","閉じる")}</Button>
      </form>
    </Card>}
    {save.isError && <p role="alert">{tr("Kiểm tra mã, giờ trùng, phòng và danh sách lớp.","Check code, time and roster.","コードと時間を確認してください")}</p>}
    {save.isSuccess && <p role="status">{tr("Đã cập nhật","Saved","保存済み")}</p>}
    {!items.length && <p>{tr("Chưa có buổi tập.","No sessions.","予定なし")}</p>}
    {items.map(item=>{
      const target = item.id;
      const present = a.attended?.[target];
      const action = now < item.start ? "trainerCancel" : "absent";
      const label = action === "absent" ? tr("Xác nhận vắng","Mark absent","欠席") : tr("Hủy chỗ của hội viên","Cancel reservation","予約取消");
      return <Card key={target} className="gap-3 p-5">
        <h2 className="text-lg font-semibold">{item.name} · {stamp(item.start)} · {timeRange(item)}</h2>
        <p>{item.branch} · {item.room}</p>
        {!roster && <div className="flex flex-wrap items-center gap-3">
          <span>{Number(!!a.bookings[target])}/{item.remaining} · {tr("Đã đặt","Booked","予約済み")}</span>
          {now < item.start && !present && !editing && <>
            <Button variant="outline" onClick={()=>{edit(item);setService(item.service);}}>{tr("Sửa","Edit","編集")}</Button>
            <Button variant="destructive" disabled={save.isPending} onClick={async ()=>{
              if(await ask(item.name+" · "+timeRange(item)+" — "+tr("Hủy cả buổi và hoàn lượt?","Cancel session and release credit?","中止して返却しますか？"))) save.mutate({schedule:"cancel",target});
            }}>{tr("Hủy buổi","Cancel session","中止")}</Button>
          </>}
        </div>}
        {a.bookings[target] && <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <strong>Member User · #{demoMember}</strong>
          {present ? <span className="text-primary-text">✓ {tr("Có mặt","Present","出席")}</span> : <>
            {canAttend(a,item,now) && <>
              <Input className="w-32" placeholder="QR code" value={code} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/>
              <Button disabled={save.isPending || !code} onClick={()=>save.mutate({attendance:"scan",target,code})}>{tr("Xác minh QR","Verify QR","QR確認")}</Button>
              <Button variant="outline" disabled={save.isPending} onClick={()=>save.mutate({attendance:"present",target})}>{tr("Có mặt","Present","出席")}</Button>
            </>}
            {(now < item.start || now >= item.end) && <Button variant="destructive" disabled={save.isPending}
              onClick={async ()=>{if (await ask(label+" · "+item.name+"?")) save.mutate({attendance:action,target});}}>{label}</Button>}
          </>}
        </div>}
      </Card>;
    })}
  </section>;
}
