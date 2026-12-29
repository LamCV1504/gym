"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  Users,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Session, Client } from "./gym-trainer";

type Props = {
  now: number;
  classes: Session[];
  clients: Client[];
  open: (page: string, id?: string) => void;
  request: <T>(path: string) => Promise<T>;
};
const booked = (c: Session) => c.capacity - c.availableSeats;

export function TrainerDashboard({
  now,
  classes,
  clients,
  open,
  request,
}: Props) {
  const { locale } = useParams<{ locale: string }>();
  const vi = locale === "vi";
  const tr = (v: string, e: string, j: string) =>
    vi ? v : locale === "ja" ? j : e;
  const time = (s: string) =>
    new Date(s).toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  const date = (s: number) =>
    new Date(s).toLocaleDateString(locale, {
      weekday: "long",
      day: "numeric",
      month: "short",
    });
  const today = new Date(now).toDateString();
  const active = classes.filter((c) => !c.cancelledAt);
  const agenda = active.filter(
    (c) => new Date(c.startsAt).toDateString() === today,
  );
  const started = agenda.filter(
    (c) => Date.parse(c.startsAt) <= now && booked(c) > 0,
  );
  const ids = JSON.stringify(started.map((c) => c.id));
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  useEffect(() => {
    let stopped = false;
    async function load() {
      for (const id of JSON.parse(ids) as string[]) {
        if (stopped) return;
        const result = await request<{
          attendanceSummary: { PENDING: number };
        }>("/classes/" + id + "/roster").catch(() => null);
        if (!stopped)
          setCounts((prev) => ({
            ...prev,
            [id]: result?.attendanceSummary?.PENDING ?? null,
          }));
      }
    }
    void load();
    return () => {
      stopped = true;
    };
  }, [ids, request]);
  const pending = started.filter((c) => counts[c.id] !== 0);
  const focus = active.find((c) => Date.parse(c.endsAt) > now);
  const live = focus && Date.parse(focus.startsAt) <= now;
  const total = agenda.reduce((n, c) => n + booked(c), 0);
  const capacity = agenda.reduce((n, c) => n + c.capacity, 0);
  const roster = (c: Session) => open("Attendance", c.id);
  return (
    <div className="@container space-y-5">
      <Card variant="featured" className="gap-5 p-5 @xl:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium capitalize">
            <CalendarDays size={17} />
            {date(now)}
          </span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-primary-text">
              {live
                ? tr("Đang diễn ra", "In session", "進行中")
                : tr("Lớp tiếp theo", "Up next", "次のクラス")}
            </p>
            <h2 className="wrap-anywhere text-2xl font-bold tracking-tight @xl:text-3xl">
              {focus?.title ??
                tr(
                  "Chưa có lớp sắp tới",
                  "No upcoming classes",
                  "次の予定はありません",
                )}
            </h2>
            {focus && (
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                <Clock3 size={16} />
                {new Date(focus.startsAt).toDateString() !== today &&
                  date(Date.parse(focus.startsAt)) + " · "}
                {time(focus.startsAt)} – {time(focus.endsAt)}
                <Users className="ml-2" size={16} />
                {booked(focus)}/{focus.capacity}
              </div>
            )}
          </div>
          <Button onClick={() => (focus ? roster(focus) : open("My Classes"))}>
            {focus
              ? live
                ? tr("Điểm danh", "Take attendance", "出欠確認")
                : tr("Xem danh sách", "View roster", "参加者一覧")
              : tr("Quản lý lớp", "Manage classes", "クラス管理")}
            <ArrowUpRight />
          </Button>
        </div>
        <div className="grid grid-cols-3 divide-x border-t pt-4 text-center">
          {[
            [
              tr("Lớp hôm nay", "Classes today", "今日のクラス"),
              agenda.length,
              "My Schedule",
            ],
            [
              tr("Đã đặt / sức chứa", "Booked / capacity", "予約 / 定員"),
              total + " / " + capacity,
              "My Classes",
            ],
            [
              tr("Học viên", "My clients", "担当会員"),
              clients.length,
              "My Clients",
            ],
          ].map(([label, value, page]) => (
            <button
              key={page}
              className="group flex flex-col items-center gap-1 px-1"
              onClick={() => open(String(page))}
            >
              <strong className="text-xl tabular-nums group-hover:text-primary-text">
                {value}
              </strong>
              <span className="text-xs text-muted-foreground">{label}</span>
            </button>
          ))}
        </div>
      </Card>
      <div className="grid items-start gap-5 @3xl:grid-cols-[1.5fr_1fr]">
        <Card className="min-w-0 gap-0 px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="text-lg font-semibold">
              {tr("Lịch dạy hôm nay", "Today’s schedule", "今日の予定")}
            </h2>
            <Button
              variant="link"
              size="sm"
              onClick={() => open("My Schedule")}
            >
              {tr("Xem lịch", "Full schedule", "予定表")}
              <ArrowUpRight />
            </Button>
          </div>
          {!agenda.length && (
            <p className="py-5 text-muted-foreground">
              {tr(
                "Hôm nay không có lớp.",
                "No classes today.",
                "本日のクラスはありません。",
              )}
            </p>
          )}
          {agenda.map((c) => {
            const ended = Date.parse(c.endsAt) <= now,
              ongoing = !ended && Date.parse(c.startsAt) <= now;
            return (
              <button
                key={c.id}
                onClick={() => roster(c)}
                className="flex items-center gap-3 border-t py-4 text-left hover:text-primary-text"
              >
                <span className="flex flex-col tabular-nums">
                  <strong>{time(c.startsAt)}</strong>
                  <small className="text-muted-foreground">
                    {time(c.endsAt)}
                  </small>
                </span>
                <span
                  className={
                    "min-w-0 flex-1 border-l-2 pl-3 " +
                    (ongoing ? "border-primary" : "border-border")
                  }
                >
                  <strong className="block wrap-anywhere">{c.title}</strong>
                  <span className="text-xs text-muted-foreground">
                    {ended
                      ? tr("Đã kết thúc", "Ended", "終了")
                      : ongoing
                        ? tr("Đang dạy", "In session", "進行中")
                        : tr("Sắp tới", "Upcoming", "予定")}
                  </span>
                </span>
                <span className="text-xs tabular-nums">
                  {booked(c)}/{c.capacity}
                </span>
                <ChevronRight size={15} />
              </button>
            );
          })}
        </Card>
        <div className="min-w-0 space-y-5">
          <Card className="gap-3 px-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <ClipboardCheck size={18} className="text-primary-text" />
              {tr("Điểm danh hôm nay", "Today’s attendance", "本日の出欠")}
            </h2>
            {!pending.length && (
              <p className="text-muted-foreground">
                {tr(
                  "Không có lượt chờ điểm danh.",
                  "No pending attendance.",
                  "未確認の出欠はありません。",
                )}
              </p>
            )}
            {pending.map((c) => (
              <button
                key={c.id}
                className="flex items-center gap-2 border-t pt-3 text-left hover:text-primary-text"
                onClick={() => roster(c)}
              >
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {time(c.startsAt)} · {c.title}
                </span>
                <span className="text-xs font-semibold text-primary-text">
                  {counts[c.id] === null
                    ? tr("Kiểm tra", "Review", "確認")
                    : counts[c.id] === undefined
                      ? "…"
                      : counts[c.id] + tr(" chờ", " pending", " 未確認")}
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
          </Card>
          <Card className="gap-3 px-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                {tr("Học viên phụ trách", "My clients", "担当会員")}
              </h2>
              <Button
                variant="link"
                size="sm"
                onClick={() => open("My Clients")}
              >
                {tr("Tất cả", "View all", "すべて")}
                <ArrowUpRight />
              </Button>
            </div>
            {!clients.length && (
              <p>
                {tr(
                  "Chưa có học viên.",
                  "No assigned clients.",
                  "担当会員なし",
                )}
              </p>
            )}
            {clients.slice(0, 4).map((c) => (
              <button
                key={c.id}
                className="flex items-center gap-3 text-left hover:text-primary-text"
                onClick={() => open("My Clients", c.id)}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary-text">
                  {c.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate">{c.name}</strong>
                  <small className="block truncate text-muted-foreground">
                    {c.fitnessGoals}
                  </small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
