"use client";

import { Filters, defaults, BookingHistory } from "../booking-tools";
import { labels } from "../../booking";
import { access } from "../../../membership/catalog";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "../../hooks/use-classes";
import { useBookClass } from "../../hooks/use-book-classes";
import { day, midnight, monday, sessions, type Session } from "../../schedule";
import { WeeklyCalendar } from "../calendar/weekly-calendar";
import { ClassDetails } from "../explore/category-card";
import { BranchFilter } from "../explore/category-list";
import { ClassCalendar } from "../class-calendar";

export function ClassesTabs() {
  const { now, locale, tr } = useClasses();
  const [filters,setFilters] = useState(defaults);
  const { account, ids, commit, enabled } = useBookClass();
  const requested = Number(useSearchParams().get("session"));
  const target = requested > 0 && requested < 4102444800000 ? requested : 0;
  const [offset, setOffset] = useState<number | null>(null);
  const [branch, setBranch] = useState("all");
  const [active,setActive] = useState(target);
  const select = (item:Session|null) => setActive(item?.start ?? 0);
  const selected = active ? sessions(midnight(active),account?.changes).find(s=>s.start===active) : null;
  const [notice, setNotice] = useState("");
  if (!now) return (
    <div aria-busy="true" className="space-y-5 pr-14">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-8 w-3/4" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
        {Array.from({length:7}, (_,i) => <div key={i} className="space-y-3">
          <Skeleton className="h-8 rounded-full" />
          <div className="space-y-3 rounded-xl border p-2">
            <Skeleton className="h-14" /><Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3" /><Skeleton className="h-3 w-2/3" /><Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>)}
      </div>
    </div>
  );

  const week = offset ?? (target ? (monday(target) - monday(now)) / (7 * day) : 0);
  const start = monday(now) + week * 7 * day;
  const all = Array.from({length:7}, (_,i) => sessions(start + i * day,account?.changes)).flat()
  const items = all.filter(s => {
    const h = new Date(s.start + 7 * 3600000).getUTCHours();
    return (branch === "all" || branch === s.branch)
      && (!filters.service || filters.service === s.service)
      && (!filters.trainer || filters.trainer === s.trainer)
      && (!filters.period || filters.period === (h < 12 ? "1" : h < 17 ? "2" : "3"))
      && (!filters.available || (s.start > now && s.remaining > 0 && !ids.includes(s.id)))
      && (!filters.included || (account && (ids.includes(s.id) || access(account,s))));
  });
  const mine = items.filter(s => ids.includes(s.id) || (s.start > now && account?.waiting?.[s.id]));
  const next = items.find(s => ids.includes(s.id) && s.start > now && s.start - now <= 1800000);

  return (
    <div className="space-y-4 pb-8 pr-14">
      <h1 className="text-2xl font-semibold">{tr("Lịch lớp học","Class schedule","クラス予定")}</h1>
      <Tabs defaultValue="all" className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="all">{tr("Tất cả","All classes","すべて")}</TabsTrigger>
            <TabsTrigger value="mine">{tr("Lớp của tôi","My classes","予約済み")} · {mine.length}</TabsTrigger>
            <TabsTrigger value="history">{tr("Lịch sử","History","履歴")}</TabsTrigger>
          </TabsList>
          <BranchFilter value={branch} change={setBranch} tr={tr} />
          <ClassCalendar start={start} locale={locale} tr={tr} move={n => setOffset(n ? week+n : 0)} />
        </div>
        <p className="text-xs text-muted-foreground">{tr("Lịch mẫu · Giờ Việt Nam · Chọn lớp để xem và đặt chỗ","Demo · Vietnam time · Select a class to view and book","デモ · ベトナム時間 · クラスを選択して予約")}</p>
        {notice && <p role="status" className="text-sm">{notice}</p>}
        {next && <p role="status">{tr("Sắp bắt đầu","Starting soon","まもなく開始")}: {next.name} · {next.branch}</p>}
        <TabsContent value="history"><BookingHistory /></TabsContent>
        {["all","mine"].map(tab => (
          <TabsContent key={tab} value={tab}>
            <div className="mb-4"><Filters items={all} value={filters} set={v => {setFilters(v); if(v===defaults) setBranch("all");}} tr={tr}/></div>
            <WeeklyCalendar {...{start, locale, now, ids, tr}} items={tab === "all" ? items : mine} onSelect={item => { setNotice(""); select(item); }} />
          </TabsContent>
        ))}
      </Tabs>
      {selected && <ClassDetails item={selected} {...{ids, now, locale, tr, enabled}} close={() => select(null)} confirm={async command => {
        const ok = await commit(command);
        setNotice(!ok ? tr("Không lưu được, vui lòng kiểm tra lại lịch.","Unable to save. Check schedule.","保存できません。")
          : labels(tr)[command.action] + ": " + selected.name);
        select(null);
      }} />}
    </div>
  );
}
