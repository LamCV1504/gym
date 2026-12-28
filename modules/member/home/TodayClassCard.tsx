"use client";

import Link from "@/components/layout/member-link";
import { usePathname } from "next/navigation";
import { Clock3, MapPin, Waves, Wind } from "lucide-react";
import { useTranslation } from "react-i18next";
import { defaultLocale, locales } from "@/i18n/types";

import { day, format, midnight, sessions, timeRange } from "../classes/schedule";
import { useClasses } from "../classes/hooks/use-classes";
import { useBookClass } from "../classes/hooks/use-book-classes";
import { useAppStore } from "@/stores/app-store";
import { Skeleton } from "@/components/ui/skeleton";

export default function TodayClassesCard() {
  const { t } = useTranslation();
  const { now, tr } = useClasses();
  const { ids, account } = useBookClass();
  const branch = useAppStore(s => s.branchName);
  const upcoming = now ? Array.from({ length: 7 }, (_, offset) =>
    sessions(midnight(now) + offset * day, account?.changes)
  ).flat().filter(s => s.branch === branch && s.end > now) : [];
  const pathname = usePathname();
  const locale = locales.find((candidate) => pathname.startsWith(`/${candidate}/`) || pathname === `/${candidate}`) ?? defaultLocale;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <section className="flex min-h-0 flex-1 flex-col" aria-labelledby="branch-classes-heading">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h3 id="branch-classes-heading" className="text-sm font-semibold text-foreground">{t("home.branch.classes", "Classes at this branch")}</h3>
          <Link href={`/${locale}/classes`} className="text-xs font-medium text-primary-text hover:underline">{t("home.branch.schedule", "Full schedule")}</Link>
        </div>
        <div className="branch-class-list min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-1" role="region" aria-labelledby="branch-classes-heading" tabIndex={0}>
          {!now ? <Skeleton className="h-16 rounded-xl" /> : !upcoming.length && <p className="text-sm text-muted-foreground">{tr("Không có lớp trong 7 ngày tới.","No classes in the next 7 days.","今後7日間のクラスはありません。")}</p>}
          {upcoming.map((item) => (
            <div key={item.id} className="flex items-center gap-1.5 rounded-lg bg-foreground/4 px-2 py-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs font-medium">{item.name}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${item.start <= now ? "bg-success/15 text-success" : "bg-primary/10 text-primary-text"}`}>
                    {ids.includes(item.id) ? tr("Đã đặt","Booked","予約済み") : item.start <= now ? t("home.branch.ongoing", "Now") : t("home.branch.upcoming", "Next")}
                  </span>
                </div>
                <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  {midnight(item.start) === midnight(now) ? tr("Hôm nay", "Today", "今日") : format(item.start, locale, { weekday: "short", day: "numeric", month: "numeric" })}
                  <MapPin size={11} aria-hidden="true" />{item.room}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-muted-foreground"><Clock3 size={12} aria-hidden="true" />{timeRange(item)}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="branch-services-heading">
        <h3 id="branch-services-heading" className="mb-1 text-xs font-semibold text-foreground">{t("home.branch.services", "Services available now")}</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-foreground/4 px-2 py-1">
            <Wind size={16} className="shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0"><p className="text-xs font-medium">Sauna</p><p className="text-[10px] text-muted-foreground">{t("home.branch.openUntil", "Open until")} 21:00</p></div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-foreground/4 px-2 py-1">
            <Waves size={16} className="shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0"><p className="text-xs font-medium">{t("home.branch.pool", "Pool")}</p><p className="text-[10px] text-muted-foreground">{t("home.branch.openUntil", "Open until")} 20:30</p></div>
          </div>
        </div>
      </section>
    </div>
  );
}
