"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, MapPin, Waves, Wind } from "lucide-react";
import { useTranslation } from "react-i18next";
import { defaultLocale, locales } from "@/i18n/types";

type ClassItem = {
  id: string;
  title: string;
  time: string;
  location: string;
  status: "ongoing" | "upcoming";
};

// Fixed preview schedule for the current branch, relative to the 17:30 snapshot.
const previewClasses: ClassItem[] = [
  { id: "1", title: "Zumba Dance", time: "17:00–18:00", location: "Studio 1", status: "ongoing" },
  { id: "2", title: "Yoga Flow", time: "18:00–19:00", location: "Room A", status: "upcoming" },
  { id: "3", title: "Strength Circuit", time: "18:30–19:30", location: "Room B", status: "upcoming" },
];

export default function TodayClassesCard() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const locale = locales.find((candidate) => pathname.startsWith(`/${candidate}/`) || pathname === `/${candidate}`) ?? defaultLocale;

  return (
    <div className="space-y-5">
      <section aria-labelledby="branch-classes-heading">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 id="branch-classes-heading" className="text-sm font-semibold text-foreground">{t("home.branch.classes", "Classes at this branch")}</h3>
          <Link href={`/${locale}/classes`} className="text-xs font-medium text-primary-text hover:underline">{t("home.branch.schedule", "Full schedule")}</Link>
        </div>
        <div className="space-y-2">
          {previewClasses.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/30 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${item.status === "ongoing" ? "bg-success/15 text-success" : "bg-primary/10 text-primary-text"}`}>
                    {item.status === "ongoing" ? t("home.branch.ongoing", "Now") : t("home.branch.upcoming", "Next")}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={11} aria-hidden="true" />{item.location}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground"><Clock3 size={12} aria-hidden="true" />{item.time}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="branch-services-heading">
        <h3 id="branch-services-heading" className="mb-3 text-sm font-semibold text-foreground">{t("home.branch.services", "Services available now")}</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/30 px-3 py-2.5">
            <Wind size={16} className="shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0"><p className="text-xs font-medium">Sauna</p><p className="text-[11px] text-muted-foreground">{t("home.branch.openUntil", "Open until")} 21:00</p></div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/30 px-3 py-2.5">
            <Waves size={16} className="shrink-0 text-primary-text" aria-hidden="true" />
            <div className="min-w-0"><p className="text-xs font-medium">{t("home.branch.pool", "Pool")}</p><p className="text-[11px] text-muted-foreground">{t("home.branch.openUntil", "Open until")} 20:30</p></div>
          </div>
        </div>
      </section>
    </div>
  );
}
