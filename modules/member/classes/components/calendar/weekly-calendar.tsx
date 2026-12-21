import { day, format, midnight, type Session } from "../../schedule";
import { ClassEventCard, type EventProps } from "./class-event-card";
import { useMembership } from "../../../membership/use-membership";

type Props = Pick<EventProps, "tr" | "onSelect"> & {
  start: number; locale: string; now: number; items: Session[]; ids: string[];
};

export function WeeklyCalendar({ start, locale, now, items, ids, onSelect, tr }: Props) {
  const { query } = useMembership();
  if (!items.length) return <p className="py-20 text-center text-muted-foreground">{tr("Không có lớp phù hợp trong tuần này.","No matching classes this week.","該当するクラスはありません。")}</p>;
  return (
    <div className="grid gap-3 rounded-3xl border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 xl:gap-0 xl:divide-x">
      {Array.from({length:7}, (_, i) => {
        const date = start + i * day;
        const today = date === midnight(now);
        const slots = items.filter(s => midnight(s.start) === date);
        return (
          <section key={date} className={"min-w-0 space-y-3 px-1.5 " + (!slots.length ? "hidden xl:block" : "")}>
            <h3 aria-current={today ? "date" : undefined} className={"rounded-full py-2 text-center text-xs font-semibold uppercase " + (today ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
              {format(date, locale, { weekday:"short",day:"2-digit",month:"2-digit" })}
            </h3>
            {slots.map(item => <ClassEventCard key={item.id} account={item.start > now ? query.data : undefined} item={item} booked={ids.includes(item.id)} onSelect={onSelect} tr={tr} />)}
          </section>
        );
      })}
    </div>
  );
}
