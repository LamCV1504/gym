"use client";

import { useParams } from "next/navigation";

import Link from "next/link";
import { ArrowUpRight, CreditCard, Pause, Play } from "lucide-react";
import { useClasses } from "../classes/hooks/use-classes";
import { day, format } from "../classes/schedule";
import type { Account } from "../membership/catalog";
import { useMembership } from "../membership/use-membership";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const compactSize = "h-[calc(4.5rem+2px)] shrink-0 rounded-xl";

type Props = { account: Account } & (
  | { compact: true }
  | {
      compact?: false;
      name?: string;
      onPlans: () => void;
      onToggle: () => void;
      blocked: boolean;
      pending: boolean;
    }
);

export function PlanPass(props: Props) {
  const { account: a, compact } = props;
  const { now, locale, tr } = useClasses();
  const remaining = Math.max(0, a.end - (a.frozenAt || now));
  const days = Math.ceil(remaining / day);
  const percent = Math.min(
    100,
    (100 * remaining) / Math.max(1, a.end - a.start),
  );
  const status = a.frozenAt
    ? tr("Tạm dừng", "Frozen", "休止")
    : days
      ? tr("Hiệu lực", "Active", "有効")
      : tr("Hết hạn", "Expired", "期限切れ");
  const left = tr(
    `Còn ${days} ngày`,
    `${days} ${days === 1 ? "day" : "days"} left`,
    `残り${days}日`,
  );
  const date = (time: number) => format(time, locale, { dateStyle: "medium" });
  const plans = tr("Xem gói tập", "View plans", "プランを見る");
  const resume = tr("Kích hoạt lại", "Resume", "再開");
  if (compact)
    return (
      <Link
        href={`/${locale}/membership?tab=plans`}
        aria-label={`${plans} ? ${a.tier}`}
        className="m-3 block shrink-0 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Card
          variant="featured"
          accent={a.tier === "Elite" ? "gold" : "primary"}
          className={`${compactSize} justify-center gap-1 px-4 py-2 hover:bg-muted`}
        >
          <div className="flex items-center justify-between gap-2">
            <strong className="text-sm text-primary-text">{a.tier}</strong>
            <ArrowUpRight className="size-4" aria-hidden />
          </div>
          {now > 0 && (
            <>
              <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                <span>{status}</span>
                <span className="tabular-nums">{left}</span>
              </div>
              <Progress value={percent} aria-label={left} />
            </>
          )}
        </Card>
      </Link>
    );
  if (!now) return <Skeleton className="m-3 h-36 rounded-xl" />;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground">
          FALIZ
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label={plans}
          onClick={props.onPlans}
        >
          <ArrowUpRight />
        </Button>
      </div>
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <CardTitle className="text-4xl font-semibold">{a.tier}</CardTitle>
          <span className="text-sm font-medium">{props.name}</span>
        </div>
        <CardDescription className="mt-1">
          {date(a.start)} — {date(a.end)}
        </CardDescription>
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
          <Badge variant={days ? "secondary" : "destructive"}>{status}</Badge>
          <span className="font-medium tabular-nums">{left}</span>
        </div>
        <Progress value={percent} aria-label={left} />
      </div>
      <div className="mt-auto space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            className="flex-auto rounded-full"
            disabled={!!a.frozenAt && props.pending}
            onClick={a.frozenAt ? props.onToggle : props.onPlans}
          >
            {a.frozenAt ? <Play size={15} /> : <CreditCard size={16} />}
            {a.frozenAt
              ? resume
              : tr("Gia hạn / Nâng hạng", "Renew / Upgrade", "更新 / 変更")}
          </Button>
          {!a.frozenAt && days > 0 && a.tier !== "Trial" && (
            <Button
              size="lg"
              variant="secondary"
              disabled={props.pending || props.blocked}
              onClick={props.onToggle}
            >
              <Pause size={14} />
              {tr("Tạm dừng", "Freeze", "休止")}
            </Button>
          )}
        </div>
        {props.blocked && !a.frozenAt && a.tier !== "Trial" && (
          <small>
            {tr(
              "Hủy các lớp dùng thẻ trước khi tạm dừng.",
              "Cancel plan bookings before freezing.",
              "休止前に予約を解除してください。",
            )}
          </small>
        )}
      </div>
    </>
  );

  return (
    <Card
      variant="featured"
      accent={a.tier === "Elite" ? "gold" : "primary"}
      className="justify-between p-6"
    >
      {content}
    </Card>
  );
}

export function CurrentPlanCard() {
  const { query } = useMembership();
  const { locale, tr } = useClasses();
  if (!query.data)
    return (
      <Link
        className={`${compactSize} m-3 flex items-center bg-muted p-4 text-sm`}
        href={`/${locale}/membership?tab=plans`}
      >
        {query.isPending
          ? "…"
          : tr("Xem gói tập", "View plans", "プランを見る")}
      </Link>
    );
  return <PlanPass compact account={query.data} />;
}
