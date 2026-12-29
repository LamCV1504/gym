"use client";

import { PlanPass } from "../components/current-plan-card";
import { useCoaching } from "../workout/use-coaching";
import { counts } from "../classes/booking";
// import Link from "@/components/layout/member-link";
import Link from "next/link";
import {
  ListSearch,
  FilterMenu,
  matchesSearch,
} from "@/components/ui/list-tools";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-time-picker";
import { EmptyArt } from "@/components/common/empty-art";
import { iso } from "../workout/model";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { useClasses } from "../classes/hooks/use-classes";
import { day, format } from "../classes/schedule";
import { useMembership } from "./use-membership";
import {
  balance,
  benefits,
  quote,
  services,
  terms,
  tiers,
  type Order,
} from "./catalog";

const money = (v: number) => v.toLocaleString("vi-VN") + " ₫";
const grid = "grid gap-4 md:grid-cols-2 xl:grid-cols-3";
const box = "gap-3 p-5";
const heading = "text-lg font-semibold";

export default function Membership() {
  const coaching = useCoaching();
  const { query, mutation, user } = useMembership();
  const { now, locale, tr } = useClasses();
  const params = useSearchParams();
  const router = useRouter();
  const [months, term] = useState(12);
  const [order, setOrder] = useState<Order | null>(null);
  const [success, done] = useState(false);
  const [search, setSearch] = useState("");
  const [historyDate, setHistoryDate] = useState("");
  const [category, filter] = useState("all");
  const a = query.data;
  const fail = tr(
    "Không thể cập nhật. Hãy thử lại.",
    "Update failed. Please retry.",
    "再試行してください",
  );
  if (query.isError || (user && user.role !== "member"))
    return <p role="alert">{fail}</p>;
  if (!a || !now)
    return (
      <div className="space-y-5" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
        <div className={grid}>
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-36" />
          ))}
        </div>
      </div>
    );

  const tabs = {
    my: tr("Thẻ của tôi", "My Membership", "会員証"),
    plans: tr("Gói tập", "Plans", "プラン"),
    services: tr("Dịch vụ", "Services", "サービス"),
    history: tr("Lịch sử", "History", "履歴"),
  };
  const tab = Object.keys(tabs).find((t) => t === params.get("tab")) ?? "my";
  const base = "/" + locale + "/membership";
  const target = params.get("service");
  const session = params.get("session");
  const back =
    "/" +
    locale +
    "/classes" +
    (session ? "?session=" + encodeURIComponent(session) : "");
  const date = (n: number) => format(n, locale, { dateStyle: "medium" });
  const history = historyDate
    ? a.history.filter((entry) => iso(entry.date) === historyDate)
    : a.history;
  const active = !a.frozenAt && a.end > now;
  const included = active ? benefits[a.tier] : [];
  const passes = a.passes.filter((p) => p.expires > now);
  const month = tr("tháng", "months", "か月");
  const days = tr("ngày", "days", "日");
  const credits = tr("lượt", "credits", "回");
  const book = tr("Đặt lịch", "Book", "予約");
  const buy = tr("Mua thêm", "Buy add-on", "追加購入");
  const renew = tr("Gia hạn", "Renew", "更新");
  const q = order && quote(a, order, now);
  const contract = coaching.data?.assignments.find((a) => a.expires > now);
  const trainers = coaching.data?.trainers ?? [];
  const ptOrder = q && q.product?.name.startsWith("PT ");
  const trainerId =
    contract?.trainer ??
    order?.trainerId ??
    (trainers.length === 1 ? trainers[0].id : undefined);
  const canBuyPT =
    coaching.data?.demoCheckout && trainers.some((t) => t.id === trainerId);
  const assigned =
    coaching.data?.plans.filter(
      (p) => p.assignment === contract?.id && !p.closed,
    ) ?? [];
  const pending = assigned.some((p) => p.decision === "pending");
  const open = (value: Order) => {
    mutation.reset();
    done(false);
    setOrder({
      ...value,
      purchaseId: "pt-" + crypto.getRandomValues(new Uint32Array(4)).join("-"),
    });
  };
  const go = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", key);
    router.push(base + "?" + next);
  };
  const blocked = Object.entries(a.bookings).some(
    ([t, s]) => s === "plan" && Number(t) + 3600000 > now,
  );
  const groups = {
    all: tr("Tất cả", "All", "すべて"),
    classes: tr("Lớp học", "Classes", "クラス"),
    pt: "PT",
    wellness: tr("Phục hồi", "Wellness", "ケア"),
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      {success && (
        <div role="status" className="rounded-xl bg-primary/10 p-4">
          {tr(
            "Đã kích hoạt gói mẫu.",
            "Demo purchase activated.",
            "デモ購入完了",
          )}
          {session && (
            <Link className="ml-2 underline" href={back}>
              {tr("Quay lại lớp", "Return to class", "クラスに戻る")}
            </Link>
          )}
        </div>
      )}
      {mutation.isError && !order && <p role="alert">{fail}</p>}
      <Tabs
        value={tab}
        onValueChange={(v) => {
          filter("all");
          setSearch("");
          go(String(v));
        }}
        className="gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            {Object.entries(tabs).map(([key, label]) => (
              <TabsTrigger key={key} value={key}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tab === "history" && (
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <DatePicker
                  aria-label={tr(
                    "Ngày giao dịch",
                    "Transaction date",
                    "取引日",
                  )}
                  placeholder={tr(
                    "Ngày giao dịch",
                    "Transaction date",
                    "取引日",
                  )}
                  value={historyDate}
                  max={iso(now)}
                  onValueChange={setHistoryDate}
                />
              </div>
              {historyDate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setHistoryDate("")}
                >
                  {tr("Xóa bộ lọc", "Clear filter", "絞り込みを解除")}
                </Button>
              )}
            </div>
          )}
          {tab === "services" && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <ListSearch
                value={search}
                change={setSearch}
                label={tr("Tìm dịch vụ", "Search services", "サービスを検索")}
              />
              <FilterMenu
                title={tr("Loại dịch vụ", "Service category", "サービスの種類")}
                count={Number(category !== "all")}
              >
                {Object.entries(groups).map(([id, name]) => (
                  <Button
                    key={id}
                    aria-pressed={category === id}
                    variant={category === id ? "default" : "outline"}
                    onClick={() => filter(id)}
                  >
                    {name}
                  </Button>
                ))}
              </FilterMenu>
            </div>
          )}
        </div>
        <TabsContent value="my" className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <PlanPass
              account={a}
              name={user?.name}
              onPlans={() => go("plans")}
              blocked={blocked}
              pending={mutation.isPending}
              onToggle={() => {
                done(false);
                mutation.mutate(a.frozenAt ? "resume" : "freeze");
              }}
            />
            <Card className="justify-center p-6">
              <small className="font-semibold uppercase tracking-widest text-primary-text">
                {tr("Dành cho bạn", "Just for you", "おすすめ")}
              </small>
              <strong className="text-3xl">
                {active && a.tier !== "Trial" ? "15–30%" : "−20%"}
              </strong>
              <p>
                {active && a.tier !== "Trial"
                  ? tr(
                      "Gia hạn giảm ít nhất 15%. Áp dụng mức cao hơn giữa ưu đãi cá nhân và thời hạn.",
                      "Renew with at least 15% off. Best term or renewal rate applies.",
                      "更新は15%以上割引。高い割引率を適用。",
                    )
                  : tr(
                      "Giảm 20% dịch vụ mua cùng thẻ.",
                      "20% off bundled services.",
                      "同時購入でサービス20%引き",
                    )}
              </p>
              <Button className="self-start" onClick={() => go("plans")}>
                {tabs.plans} →
              </Button>
            </Card>
          </div>
          <h2 className={heading}>
            {tr("Quyền lợi trong thẻ", "Included benefits", "特典")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {included.map((b) => (
              <Badge key={b} variant="secondary" className="px-3 py-2">
                {b} · {a.tier === "Trial" ? "5" : "∞"}
              </Badge>
            ))}
            {!active && "—"}
          </div>
          <div className="flex justify-between">
            <h2 className={heading}>
              {tr("Dịch vụ của tôi", "My services", "購入済み")}
            </h2>
            <Button variant="link" onClick={() => go("services")}>
              {buy} →
            </Button>
          </div>
          {contract && (
            <Card className={box}>
              <strong>
                PT · {contract.trainerName} · {date(contract.expires - 1)}
              </strong>
              {pending || assigned.some((p) => p.approved) ? (
                <Link
                  className="text-primary-text underline"
                  href={"/" + locale + "/workout?tab=overview"}
                >
                  {pending
                    ? tr(
                        "Xem và kích hoạt chương trình",
                        "Review and activate program",
                        "プログラムを確認して有効化",
                      )
                    : tr(
                        "Xem chương trình",
                        "View program",
                        "プログラムを見る",
                      )}{" "}
                  →
                </Link>
              ) : (
                <p>
                  {tr(
                    "PT chưa gửi chương trình tập luyện.",
                    "Waiting for your trainer’s program.",
                    "トレーナーからのプログラムを待っています。",
                  )}
                </p>
              )}
            </Card>
          )}
          <div className={grid}>
            {passes.map((p) => {
              const { held, used, returned } = counts(a, p.id, now);
              return (
                <Card key={p.id} className={box}>
                  <strong>{p.name}</strong>
                  <p className="text-xl">
                    {p.count
                      ? balance(a, p) + " / " + p.count + " " + credits
                      : Math.ceil((p.expires - now) / day) + " " + days}
                  </p>
                  <small>
                    {held} {tr("đang giữ", "reserved", "予約")} ·{" "}
                    {date(p.expires)}
                  </small>
                  {!!p.count && (
                    <small>
                      {used} {tr("đã dùng", "used", "使用済み")} · {returned}{" "}
                      {tr("đã hoàn", "returned", "返却")}
                    </small>
                  )}
                  {p.count > 0 && balance(a, p) > 0 && (
                    <Link
                      className="text-primary-text"
                      href={
                        p.name === target ? back : "/" + locale + "/classes"
                      }
                    >
                      {book} →
                    </Link>
                  )}
                </Card>
              );
            })}
          </div>
          <h2 className={heading}>
            {tr("Gợi ý cho bạn", "Recommended services", "おすすめサービス")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {services
              .filter(
                (s) =>
                  !included.includes(s.name) &&
                  !passes.some((p) => p.name === s.name && balance(a, p) > 0),
              )
              .slice(0, 3)
              .map((s) => (
                <Button
                  key={s.name}
                  variant="outline"
                  onClick={() => open({ extra: s.name, months })}
                >
                  {s.name} →
                </Button>
              ))}
          </div>
        </TabsContent>
        <TabsContent value="plans" className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {terms.map((n) => (
              <Button
                key={n}
                variant={n === months ? "default" : "outline"}
                aria-pressed={n === months}
                onClick={() => term(n)}
              >
                {n} {month}
              </Button>
            ))}
          </div>
          <div className={grid}>
            {tiers.slice(1).map((tier) => {
              const price = quote(a, { tier, months }, now);
              return (
                <Card key={tier} className={box}>
                  <h2 className="text-2xl font-semibold">{tier}</h2>
                  {price && (
                    <>
                      <strong>{money(price.total)}</strong>
                      {price.savings > 0 && (
                        <Badge variant="secondary">
                          −{money(price.savings)}
                        </Badge>
                      )}
                    </>
                  )}
                  <p className="flex-1 text-muted-foreground">
                    {benefits[tier].join(" · ")}
                  </p>
                  <Button
                    disabled={!price}
                    onClick={() => open({ tier, months })}
                  >
                    {!price
                      ? tr("Chưa khả dụng", "Unavailable", "利用不可")
                      : tier === a.tier
                        ? renew
                        : tr("Chọn", "Select", "選択")}{" "}
                    · {tier}
                  </Button>
                </Card>
              );
            })}
            <Card className={box}>
              <strong>
                Trial · 5 {credits} · 14 {days} · {money(150000)}
              </strong>
              <p className="flex-1">Gym · Cardio</p>
              <Button
                disabled={!quote(a, { tier: "Trial", months: 1 }, now)}
                onClick={() => open({ tier: "Trial", months: 1 })}
              >
                {tr(
                  "Tập thử · Chỉ hội viên mới",
                  "Trial · New members only",
                  "体験 · 新規限定",
                )}
              </Button>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="services" className="space-y-4">
          <div className={grid}>
            {services
              .filter(
                (s) =>
                  matchesSearch(s.name, search) &&
                  (category === "all" ||
                    category ===
                      (s.name.startsWith("PT")
                        ? "pt"
                        : ["Recovery", "Sauna"].includes(s.name)
                          ? "wellness"
                          : "classes")),
              )
              .sort(
                (x, y) => Number(y.name === target) - Number(x.name === target),
              )
              .map((s) => {
                const owned = included.includes(s.name);
                const price = quote(a, { extra: s.name, months }, now);
                return (
                  <Card
                    key={s.name}
                    className={
                      box + (s.name === target ? " ring-2 ring-primary" : "")
                    }
                  >
                    <h2 className={heading}>{s.name}</h2>
                    {owned ? (
                      <Badge variant="secondary">
                        {tr("Đã bao gồm", "Included", "対象")}
                      </Badge>
                    ) : (
                      <>
                        <span>
                          {s.count || "∞"} {credits} · {s.days} {days}
                        </span>
                        <strong>{money(price?.total ?? s.price)}</strong>
                        {!!price?.savings && (
                          <Badge>−{money(price.savings)}</Badge>
                        )}
                      </>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2">
                      {s.count > 0 &&
                        (owned ||
                          passes.some(
                            (p) => p.name === s.name && balance(a, p) > 0,
                          )) && (
                          <Link
                            className="py-2 text-primary-text"
                            href={
                              s.name === target
                                ? back
                                : "/" + locale + "/classes"
                            }
                          >
                            {book} →
                          </Link>
                        )}
                      {!owned && (
                        <Button onClick={() => open({ extra: s.name, months })}>
                          {buy} · {s.name}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
          </div>
        </TabsContent>
        <TabsContent value="history">
          <Card className="gap-0 divide-y px-5">
            {!history.length && (
              <EmptyArt
                text={
                  historyDate
                    ? tr(
                        "Không có giao dịch trong ngày này.",
                        "No transactions on this date.",
                        "この日の取引はありません。",
                      )
                    : tr(
                        "Chưa có giao dịch.",
                        "No transactions yet.",
                        "取引はまだありません。",
                      )
                }
              />
            )}
            {history.map((entry, i) => (
              <div
                key={i}
                className="flex flex-wrap justify-between gap-3 py-4"
              >
                <span>{date(entry.date)}</span>
                <strong>{entry.title}</strong>
                <span>
                  {entry.amount !== undefined ? money(entry.amount) : "—"}
                </span>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog
        open={!!order}
        onOpenChange={(v) => {
          if (!v) setOrder(null);
        }}
      >
        <DialogContent className="inset-0 m-auto h-fit max-h-[90dvh] w-[min(28rem,92vw)] space-y-4 rounded-3xl p-6">
          <DialogTitle className={heading}>
            {tr("Xác nhận đơn hàng", "Review order", "注文確認")}
          </DialogTitle>
          {order && q ? (
            <>
              {order.tier && (
                <>
                  <strong>
                    {order.tier} ·{" "}
                    {order.tier === "Trial"
                      ? "5 " + credits
                      : order.months + " " + month}{" "}
                    · {money(q.base)}
                  </strong>
                  <p>
                    {tr("Áp dụng ngay đến", "Effective now until", "有効期限")}{" "}
                    {date(q.expires)}
                  </p>
                  <p className="font-semibold">
                    {tr(
                      "Chọn một dịch vụ mua kèm",
                      "Bundle one service",
                      "セット追加",
                    )}{" "}
                    · −20%
                  </p>
                  {services
                    .filter((s) => !benefits[order.tier!].includes(s.name))
                    .map((s) => (
                      <label
                        className="flex items-center gap-2 text-sm"
                        key={s.name}
                      >
                        <Checkbox
                          checked={order.extra === s.name}
                          onCheckedChange={(v) =>
                            setOrder({
                              ...order,
                              extra: v ? s.name : undefined,
                            })
                          }
                        />
                        {s.name} · {s.count || "∞"} / {s.days} {days} ·{" "}
                        {money(s.price)}
                      </label>
                    ))}
                </>
              )}
              {q.product && (
                <p>
                  {q.product.name} · {q.product.count || "∞"} {credits} ·{" "}
                  {q.product.days} {days} · {money(q.price)}
                </p>
              )}
              {ptOrder && (
                <fieldset className="space-y-2">
                  <legend className="font-semibold">
                    {tr("PT phụ trách", "Assigned trainer", "担当トレーナー")}
                  </legend>
                  {contract ? (
                    <p>{contract.trainerName}</p>
                  ) : (
                    trainers.map((t) => (
                      <label className="flex items-center gap-2" key={t.id}>
                        <input
                          type="radio"
                          name="trainer"
                          checked={trainerId === t.id}
                          onChange={() =>
                            setOrder({ ...order, trainerId: t.id })
                          }
                        />
                        {t.name}
                      </label>
                    ))
                  )}
                  {coaching.data && !coaching.data.demoCheckout && (
                    <p role="alert">
                      {tr(
                        "Gói PT cần được kích hoạt qua hệ thống hội viên.",
                        "PT service requires membership activation.",
                        "会員システムで有効化が必要です。",
                      )}
                    </p>
                  )}
                  {!coaching.loading && !trainers.length && (
                    <p role="alert">
                      {coaching.error ??
                        tr(
                          "Chưa có PT khả dụng.",
                          "No trainer available.",
                          "担当可能なトレーナーがいません。",
                        )}
                    </p>
                  )}
                </fieldset>
              )}
              <p className="border-t pt-3">
                {tr("Tiết kiệm", "Savings", "割引")} · {money(q.savings)}
              </p>
              <strong className="block text-2xl">{money(q.total)}</strong>
              <Button
                disabled={mutation.isPending || (!!ptOrder && !canBuyPT)}
                className="w-full"
                onClick={() =>
                  mutation.mutate(
                    { ...order, trainerId: ptOrder ? trainerId : undefined },
                    {
                      onSuccess: () => {
                        setOrder(null);
                        done(true);
                        go("my");
                      },
                    },
                  )
                }
              >
                {tr("Xác nhận mua thử", "Confirm demo purchase", "デモ購入")}
              </Button>
            </>
          ) : (
            <p>{fail}</p>
          )}
          {mutation.isError && <p role="alert">{fail}</p>}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setOrder(null)}
          >
            {tr("Đóng", "Close", "閉じる")}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
