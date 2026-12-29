"use client";

import { ListSearch, FilterMenu, matchesSearch } from "@/components/ui/list-tools";
import { EmptyArt } from "@/components/common/empty-art";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  const [tab, setTab] = useState("mine");
  const [search,setSearch] = useState("");
  const [filters,setFilters] = useState(defaults);
  const { account, ids, commit, enabled } = useBookClass();
  const requested = Number(useSearchParams().get("session"));
  const target = requested > 0 && requested < 4102444800000 ? requested : 0;
  const [pickedDate, setPickedDate] = useState<number | null>(null);
  const [branch, setBranch] = useState("all");
  const [active,setActive] = useState(target);
  const select = (item:Session|null) => setActive(item?.start ?? 0);
  const selected = active ? sessions(midnight(active),account?.changes).find(s=>s.start===active) : null;
  const [notice, setNotice] = useState("");
  if (!now) return (
    <div aria-busy="true" className="space-y-5">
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

  const date = pickedDate ?? midnight(target || now);
  const start = monday(date);
  const all = Array.from({length:7}, (_,i) => sessions(start + i * day,account?.changes)).flat()
  const items = all.filter(s => {
    const h = new Date(s.start + 7 * 3600000).getUTCHours();
    return matchesSearch([s.name,s.trainer,s.service,s.branch,s.room].join(" "), search)
      && (branch === "all" || branch === s.branch)
      && (!filters.service || filters.service === s.service)
      && (!filters.trainer || filters.trainer === s.trainer)
      && (!filters.period || filters.period === (h < 12 ? "1" : h < 17 ? "2" : "3"))
      && (!filters.available || (s.start > now && s.remaining > 0 && !ids.includes(s.id)))
      && (!filters.included || (account && (ids.includes(s.id) || access(account,s))));
  });
  const mine = all.filter(s => ids.includes(s.id) || (s.start > now && account?.waiting?.[s.id]));
  const next = mine.find(s => ids.includes(s.id) && s.start > now && s.start - now <= 1800000);
  const count = Object.values(filters).filter(Boolean).length + Number(branch !== "all");
  const filtered = count > 0 || !!search.trim();

  function resetFilters() {
    setSearch("");
    setBranch("all");
    setFilters(defaults);
  }

  return (
    <div className="space-y-4 pb-8">
      <Tabs value={tab} onValueChange={value => setTab(String(value))} className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="w-full p-0.5 sm:w-fit [&>button]:min-h-8 [&>button]:py-1 max-sm:[&>button]:px-2 max-sm:[&>button]:text-xs">
            <TabsTrigger value="mine">
              {tr("Lớp của tôi","My classes","予約済み")}
              {!!mine.length && <span className="rounded-full bg-foreground/10 px-1.5 text-xs tabular-nums">{mine.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="all">{tr("Tất cả lớp","All classes","すべて")}</TabsTrigger>
            <TabsTrigger value="history">{tr("Lịch sử","History","履歴")}</TabsTrigger>
          </TabsList>
          {tab !== "history" && (
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <ClassCalendar date={date} tr={tr} pick={setPickedDate} />
              <ListSearch value={search} change={setSearch} label={tr("Tìm lớp, huấn luyện viên","Search classes or trainers","クラス・講師を検索")} />
              <FilterMenu title={tr("Lọc lớp học","Filter classes","クラスを絞り込む")}
                count={count}>
                <BranchFilter value={branch} change={setBranch} tr={tr} />
                <Filters items={all} value={filters} set={v => {setFilters(v); if(v===defaults) setBranch("all");}} tr={tr}/>
              </FilterMenu>
            </div>
          )}
        </div>
        {notice && <p role="status" className="text-sm">{notice}</p>}
        {next && tab !== "history" && <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm">
          {tr("Sắp bắt đầu","Starting soon","まもなく開始")}: {next.name} · {next.branch}
        </p>}
        <TabsContent value="history">
          <Card className="px-5 py-2"><BookingHistory /></Card>
        </TabsContent>
        {["mine","all"].map(value => {
          const visible = value === "mine" ? items.filter(s => mine.includes(s)) : items;
          const noBookings = value === "mine" && !mine.length;
          return (
            <TabsContent key={value} value={value}>
              <Card className="@container/card gap-0 py-0">
                {visible.length ? (
                  <WeeklyCalendar {...{start, locale, now, ids, tr}} items={visible} onSelect={item => { setNotice(""); select(item); }} />
                ) : (
                  <div className="flex flex-col items-center px-4 py-8">
                    <EmptyArt text={noBookings
                      ? tr("Bạn chưa đặt lớp nào trong tuần này.","You have no bookings this week.","今週の予約はありません。")
                      : tr("Không có lớp phù hợp trong tuần này.","No matching classes this week.","該当するクラスはありません。")} />
                    {noBookings ? (
                      <Button onClick={() => { resetFilters(); setTab("all"); }}>
                        {tr("Xem tất cả lớp","View all classes","すべてのクラスを見る")}
                      </Button>
                    ) : filtered && (
                      <Button variant="outline" onClick={resetFilters}>{tr("Xóa bộ lọc","Clear filters","絞り込みを解除")}</Button>
                    )}
                  </div>
                )}
              </Card>
            </TabsContent>
          );
        })}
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
