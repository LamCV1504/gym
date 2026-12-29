"use client";

// import Link from "@/components/layout/member-link";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { useChatHistory } from "@/modules/chat/conversation";
import { useMomentInbox } from "../../home/FloatingMoments";
import {
  Bell,
  CalendarDays,
  Images,
  MessageCircle,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMembership } from "../../membership/use-membership";
import { useClasses, type Translate } from "../hooks/use-classes";
import { labels, lookup, type BookingEvent } from "../booking";
import { format, hour, type Session } from "../schedule";
import type { Account } from "../../membership/catalog";

export const defaults = {
  service: "",
  trainer: "",
  period: "",
  available: false,
  included: false,
};
export function Filters({
  items,
  value,
  set,
  tr,
}: {
  items: Session[];
  value: typeof defaults;
  set: (v: typeof defaults) => void;
  tr: Translate;
}) {
  const fields = {
    service: [
      tr("Dịch vụ", "Service", "サービス"),
      ...new Set(items.map((s) => s.service)),
    ],
    trainer: [
      tr("Huấn luyện viên", "Trainer", "トレーナー"),
      ...new Set(items.map((s) => s.trainer)),
    ],
    period: [
      tr("Khung giờ", "Time", "時間帯"),
      tr("Sáng", "Morning", "朝"),
      tr("Chiều", "Afternoon", "午後"),
      tr("Tối", "Evening", "夕方"),
    ],
  };
  return (
    <div className="grid gap-3 text-sm [&_button[role=combobox]]:w-full">
      {(["service", "trainer", "period"] as const).map((key) => {
        const options = fields[key];
        return (
          <Select
            key={key}
            value={value[key] || "all"}
            onValueChange={(v) =>
              set({ ...value, [key]: v === "all" ? "" : v })
            }
          >
            <SelectTrigger aria-label={options[0]}>
              <SelectValue>
                {key === "period"
                  ? options[Number(value.period)]
                  : value[key] || options[0]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {options.map((text, i) => (
                <SelectItem
                  key={text}
                  value={!i ? "all" : key === "period" ? String(i) : text}
                >
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
      <label className="flex items-center gap-2">
        <Checkbox
          checked={value.available}
          onCheckedChange={(available) => set({ ...value, available })}
        />
        {tr("Còn chỗ", "Available", "空きあり")}
      </label>
      <label className="flex items-center gap-2">
        <Checkbox
          checked={value.included}
          onCheckedChange={(included) => set({ ...value, included })}
        />
        {tr("Có quyền lợi", "Covered", "対象")}
      </label>
      <Button variant="link" onClick={() => set(defaults)}>
        {tr("Đặt lại", "Reset", "リセット")}
      </Button>
    </div>
  );
}

function timeline(a: Account, now: number) {
  const events: BookingEvent[] = [...(a.events ?? [])];
  for (const [session, source] of Object.entries(a.bookings)) {
    const date = Number(session) + hour;
    if (date <= now && a.attended?.[session])
      events.push({ session, source, date, action: "book" });
  }
  return events.sort((a, b) => b.date - a.date);
}

export function BookingHistory() {
  const {
    query: { data: a },
  } = useMembership();
  const { now, locale, tr } = useClasses();
  if (!a || !now) return null;
  const events = timeline(a, now);
  return (
    <div className="divide-y text-sm">
      {!events.length && (
        <p className="py-5">
          {tr("Chưa có hoạt động", "No activity yet", "履歴なし")}
        </p>
      )}
      {events.map((event, i) => (
        <BookingRow
          key={i}
          event={event}
          account={a}
          now={now}
          locale={locale}
          tr={tr}
        />
      ))}
    </div>
  );
}

function BookingRow({
  event,
  account: a,
  now,
  locale,
  tr,
  compact = false,
}: {
  event: BookingEvent;
  account: Account;
  now: number;
  locale: ReturnType<typeof useClasses>["locale"];
  tr: Translate;
  compact?: boolean;
}) {
  const names = labels(tr);
  const stamp = (t: number) =>
    format(t, locale, { dateStyle: "short", timeStyle: "short" });
  const item = event.snapshot ?? lookup(event.session, a);
  if (!item) return null;
  const action =
    event.date === item.end && event.action === "book"
      ? "completed"
      : event.action === "wait" &&
          now >= item.start &&
          a.waiting?.[item.id] === event.date
        ? "expired"
        : event.action;
  return (
    <Link
      className={
        compact ? rowStyle : "block space-y-1 py-3 hover:text-primary-text"
      }
      href={`/${locale}/classes?session=${event.session}`}
    >
      {compact && <CalendarDays size={17} className="shrink-0" />}
      <div className="min-w-0">
        <strong>
          {names[action]} · {item.name}
        </strong>
        <p className={compact ? "text-xs text-muted-foreground" : undefined}>
          {event.from && stamp(Number(event.from)) + " → "}
          {stamp(item.start)} · {item.branch}
        </p>
        {!compact && (
          <small className="text-muted-foreground">
            {stamp(event.date)} · {event.source ?? "—"}
          </small>
        )}
      </div>
    </Link>
  );
}

const rowStyle =
  "flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm hover:bg-accent";

function EmptyNotifications({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-sm text-muted-foreground">
      <svg
        aria-hidden="true"
        viewBox="0 0 128 96"
        className="w-32 text-primary-text"
        fill="none"
      >
        <ellipse
          cx="64"
          cy="46"
          rx="46"
          ry="40"
          fill="currentColor"
          opacity=".08"
        />
        <ellipse
          cx="64"
          cy="86"
          rx="26"
          ry="3"
          fill="currentColor"
          opacity=".15"
        />
        <g
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="rotate(-12 64 46)"
        >
          <path d="M60 24v-4a4 4 0 0 1 8 0v4M57 66a7 7 0 0 0 14 0" />
          <path
            d="M44 45a20 20 0 0 1 40 0c0 12 8 12 8 17a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4c0-5 8-5 8-17Z"
            fill="currentColor"
            fillOpacity=".18"
          />
          <path d="M52 44q0-7 7-10" />
        </g>
        <path
          d="M98 14v14m-7-7h14M24 48v10m-5-5h10"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="105" cy="61" r="3" fill="currentColor" />
      </svg>
      {label}
    </div>
  );
}

export function BookingBell({
  chat,
  active,
  onChat,
}: {
  chat: ReturnType<typeof useChatHistory>;
  active: string | null;
  onChat: (id: string) => void;
}) {
  const {
    query: { data },
  } = useMembership();
  const { now, tr, locale } = useClasses();
  const [open, setOpen] = useState(false);
  const previous = useRef<{ key?: string; counts: Map<string, number> } | null>(
    null,
  );
  const soon = Object.keys(data?.bookings ?? {}).filter(
    (t) => Number(t) > now && Number(t) - now <= 24 * hour,
  );
  const events =
    data && now
      ? timeline(data, now)
          .filter((e) => e.snapshot || lookup(e.session, data))
          .slice(0, 6)
      : [];
  const unread = chat.items
    .filter((c) => c.unread)
    .sort((a, b) => (b.latest ?? 0) - (a.latest ?? 0));
  const inbox = useMomentInbox();
  const moments = inbox.uid === chat.key ? inbox.unread : [];
  const count = unread.reduce(
    (sum, c) => sum + (c.unread ?? 0),
    soon.length + moments.length,
  );
  const title = tr("Thông báo", "Notifications", "通知");

  useEffect(() => {
    if (!chat.ready) return;
    const before = previous.current;
    previous.current = {
      key: chat.key,
      counts: new Map(chat.items.map((c) => [c.id, c.unread ?? 0])),
    };
    if (!before || before.key !== chat.key) return;
    for (const item of chat.items) {
      if (
        item.id === active ||
        (item.unread ?? 0) <= (before.counts.get(item.id) ?? 0)
      )
        continue;
      toast.message(item.name, {
        id: "chat-" + item.id,
        description: tr("Bạn có tin nhắn mới", "New message", "新着メッセージ"),
        action: {
          label: tr("Mở", "Open", "開く"),
          onClick: () => {
            setOpen(false);
            onChat(item.id);
          },
        },
      });
    }
  }, [chat.ready, chat.items, chat.key, active, onChat, tr]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="outline" size="icon" />}
        aria-label={title + (count ? " (" + count + ")" : "")}
        className="relative size-9 rounded-xl bg-card shadow-md sm:size-10"
      >
        <Bell />
        {!!count && (
          <span
            aria-live="polite"
            className="absolute -right-1 -top-1 min-w-4 rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[70dvh] w-[min(23rem,90vw)] overflow-auto p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <strong>{title}</strong>
          {(!!unread.length || !!moments.length) && (
            <button
              className="text-xs text-primary-text hover:underline disabled:opacity-50"
              disabled={!!unread.length && !chat.connected}
              onClick={() => {
                unread.forEach((c) =>
                  chat.socket.emit("chat:read", { id: c.id, last: c.latest }),
                );
                if (moments.length) inbox.markAll();
              }}
            >
              {tr("Đánh dấu đã đọc", "Mark all read", "すべて既読にする")}
            </button>
          )}
        </div>
        {!count && !events.length ? (
          <EmptyNotifications
            label={tr(
              "Chưa có thông báo",
              "No notifications yet",
              "通知はありません",
            )}
          />
        ) : (
          <div
            className="mt-2 space-y-1"
            onClick={(event) => {
              if ((event.target as Element).closest("a")) setOpen(false);
            }}
          >
            {unread.map((c) => (
              <button
                key={"chat-" + c.id}
                onClick={() => {
                  setOpen(false);
                  onChat(c.id);
                }}
                className={rowStyle}
              >
                {c.type === "class" ? (
                  <UsersRound size={17} />
                ) : (
                  <MessageCircle size={17} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {c.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {c.preview}
                  </span>
                </span>
                <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                  {c.unread}
                </span>
              </button>
            ))}
            {moments.map((story) => (
              <button
                key={"moment-" + story.id}
                onClick={() => {
                  setOpen(false);
                  inbox.open(story.id);
                }}
                className={rowStyle}
              >
                <Images size={17} className="text-amber-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {story.name} · {story.kind}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {story.caption}
                  </span>
                </span>
                <span className="size-2 rounded-full bg-amber-500" />
              </button>
            ))}
            {data &&
              soon
                .map(Number)
                .sort((a, b) => a - b)
                .map((t) => (
                  <Link
                    key={"soon-" + t}
                    href={`/${locale}/classes?session=${t}`}
                    className={rowStyle}
                  >
                    <CalendarDays
                      size={17}
                      className="shrink-0 text-primary-text"
                    />
                    <span>
                      {tr("Sắp đến", "Upcoming", "予定")} ·{" "}
                      {lookup(String(t), data)?.name} ·{" "}
                      {Math.ceil((t - now) / 60000)} min
                    </span>
                  </Link>
                ))}
            {data &&
              events.map((event, i) => (
                <BookingRow
                  key={i}
                  compact
                  account={data}
                  event={event}
                  now={now}
                  locale={locale}
                  tr={tr}
                />
              ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
