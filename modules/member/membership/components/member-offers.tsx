"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clock3, Pause, Play, TicketPercent, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Translate } from "../../classes/hooks/use-classes";
import { format } from "../../classes/schedule";
import { quote, terms, type Account } from "../catalog";

function offersFor(account: Account, now: number, locale: string, tr: Translate) {
  const renew = account.end > now && account.tier !== "Trial";
  const tier = renew ? account.tier : "Plus";
  const offers = [];
  const short = quote(account, {tier, months:1}, now);
  const long = quote(account, {tier, months:24}, now);
  const percent = (amount:number, base:number) => Math.round(amount * 100 / base);
  const always = tr("Chưa có ngày kết thúc", "No end date set", "終了日未定");
  if (short && long) {
    const min = percent(short.savings, short.base);
    const max = percent(long.savings, long.base);
    const date = format(account.end, locale, {dateStyle:"medium",timeStyle:"short"});
    offers.push({
      id:"plan",
      image:"/offers/membership.webp",
      rate:renew ? `${min}–${max}%` : `${max}%`,
      title:renew ? tr(`Gia hạn thẻ ${tier}`, `Renew your ${tier} plan`, `${tier} プランの更新`)
        : tr("Gói tập 24 tháng","24-month membership","24か月プラン"),
      summary:renew ? tr("Gia hạn càng lâu, tiết kiệm càng nhiều.", "Save more with a longer renewal.", "長期更新でさらにお得に。")
        : tr("Giảm giá khi đăng ký dài hạn.", "Save on a long-term plan.", "長期契約でお得に。"),
      validity:renew ? tr(`Trước ${date}`, `Before ${date}`, `${date} まで`) : always,
      terms:renew ? tr(
        `Gia hạn đúng hạng ${tier} trước khi thẻ hết hạn. Mức giảm tối thiểu là ${min}%. Hệ thống chọn mức cao hơn giữa ưu đãi gia hạn và kỳ hạn, không cộng dồn.`,
        `Renew the same ${tier} tier before expiry for at least ${min}% off. The higher of the renewal and term discounts applies. They cannot be combined.`,
        `有効期限前に同じ${tier}プランを更新すると最低${min}%割引。更新割引と期間割引の高い方を適用し、併用はできません。`)
        : tr("Đăng ký Basic, Plus hoặc Elite trong 24 tháng. Không áp dụng cho thẻ dùng thử.",
          "Choose Basic, Plus or Elite for 24 months. Trial memberships are excluded.",
          "Basic、Plus、Eliteの24か月契約が対象です。体験プランは対象外です。"),
      rates:terms.map(months=>{
        const price = quote(account,{tier,months},now)!;
        return {months,rate:percent(price.savings,price.base)};
      }),
    });
    const bundle = quote(account,{tier,months:1,extra:"Recovery"},now)!;
    offers.push({
      id:"bundle",
      image:"/offers/bundle.webp",
      rate:percent(bundle.savings-short.savings,bundle.price)+"%",
      title:tr("Dịch vụ mua kèm","Service bundle","セット割引"),
      summary:tr("Thêm dịch vụ khi mua thẻ tập.", "Add a service to your membership.", "入会時にサービスを追加。"),
      validity:tr("Khi mua cùng thẻ","With a membership purchase","プラン同時購入時"),
      terms:tr("Chọn một dịch vụ ngoài quyền lợi của thẻ trong cùng đơn hàng. Ưu đãi chỉ áp dụng trên giá dịch vụ, không cộng thêm giảm giá Recovery mua riêng.",
        "Add one service outside your plan benefits in the same order. The discount applies to the service price only and replaces the standalone Recovery discount.",
        "プランに含まれないサービスを同時に1つ購入すると、サービス料金のみ割引。Recovery単体割引との併用はできません。"),
    });
  }
  const recovery = quote(account,{months:1,extra:"Recovery"},now);
  if (recovery?.product) {
    const money = (amount:number) => amount.toLocaleString("vi-VN")+" ₫";
    offers.push({
      id:"recovery",
      image:"/offers/recovery.webp",
      rate:percent(recovery.savings,recovery.price)+"%",
      title:tr("Gói phục hồi","Recovery pack","リカバリーパック"),
      summary:tr("Mua riêng dịch vụ Recovery.", "Save on standalone Recovery.", "Recovery単体購入で割引。"),
      validity:always,
      terms:tr("Áp dụng khi mua riêng gói Recovery. Không cộng dồn với ưu đãi mua kèm thẻ.",
        "Applies to a standalone Recovery purchase. Cannot be combined with the membership bundle discount.",
        "Recovery単体購入が対象です。セット割引との併用はできません。"),
      price:`${money(recovery.price)} → ${money(recovery.total)}`,
    });
  }
  return offers;
}

export function MemberOffers({account,now,locale,tr}:{
  account:Account; now:number; locale:string; tr:Translate;
}) {
  const offers = offersFor(account,now,locale,tr);
  const [index,setIndex] = useState(0);
  const [paused,setPaused] = useState(false);
  const [hovered,setHovered] = useState(false);
  const [open,setOpen] = useState(false);
  const touch = useRef<number | null>(null);
  const count = offers.length;
  const current = count ? index % count : 0;
  const offer = offers[current];
  const label = tr("Ưu đãi dành cho bạn","Just for you","おすすめの特典");

  useEffect(()=>{
    if (count < 2 || paused || hovered || open) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(()=>{
      if (!document.hidden && !motion.matches) setIndex(i=>(i+1)%count);
    },5000);
    return ()=>window.clearInterval(timer);
  },[count,paused,hovered,open,index]);

  if (!offer) return null;
  return (
    <section aria-label={label}
      className="@container relative isolate flex min-h-72 min-w-0 touch-pan-y flex-col justify-between overflow-hidden rounded-xl border border-orange-300/20 bg-[#140f0d] p-5 text-white sm:p-6"
      onPointerEnter={event=>setHovered(event.pointerType==="mouse")} onPointerLeave={()=>setHovered(false)}
      onFocusCapture={event=>{if(event.target.matches(":focus-visible")) setPaused(true)}}
      onTouchStart={event=>{touch.current=open ? null : event.touches[0].clientX}}
      onTouchCancel={()=>{touch.current=null}}
      onTouchEnd={event=>{
        const start=touch.current;
        touch.current=null;
        if(start===null || count<2)return;
        const dx=event.changedTouches[0].clientX-start;
        if(Math.abs(dx)>40)setIndex((current+(dx<0?1:-1)+count)%count);
      }}>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_84%_47%,#552308_0%,#2d150b_28%,#17110f_68%)]" />
      <div key={offer.id} className="absolute inset-y-0 -right-[3%] -z-10 w-[54%] mix-blend-screen @max-[20rem]:inset-y-auto @max-[20rem]:bottom-0 @max-[20rem]:aspect-square @max-[20rem]:w-[52%] motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
        <Image fill alt="" src={offer.image} sizes="(min-width:1024px) 26vw, 60vw" className="object-contain object-center" />
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#120e0c_0%,#120e0ced_32%,#120e0c40_60%,transparent_72%),linear-gradient(0deg,#120e0cf5,transparent_35%)]"/>
      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[.16em] text-orange-300">
        <span className="flex items-center gap-2"><TicketPercent size={16}/>{label}</span>
        {count>1 && <span className="rounded-full bg-black/40 px-2.5 py-1 tabular-nums tracking-wider text-white">{current+1} / {count}</span>}
      </div>
      <div key={offer.id+"-copy"} className="my-4 w-[65%] @max-[20rem]:w-full min-h-40 space-y-1 @min-[20rem]:min-h-36 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
        <strong className="block text-[clamp(2.25rem,12cqw,4rem)] font-black leading-none tracking-tight text-orange-400">{offer.rate}</strong>
        <h2 className="text-lg font-bold leading-tight">{offer.title}</h2>
        <p className="text-sm text-white/90 [text-shadow:0_1px_4px_#120e0c]">{offer.summary}</p>
        <p className="flex items-center gap-1.5 pt-1 text-xs text-orange-100"><Clock3 className="shrink-0" size={13}/>{offer.validity}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 @max-[16rem]:flex-col @max-[16rem]:items-start">
        <button type="button" onClick={()=>setOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-orange-400 px-4 text-sm font-semibold text-black hover:bg-orange-300">
          {tr("Xem chi tiết","View details","詳細を見る")} <ArrowUpRight size={16}/>
        </button>
        {count>1 && <div className="flex items-center">
          {offers.map((item,i)=><button key={item.id} type="button" aria-label={item.title} aria-pressed={i===current}
            className="grid h-10 min-w-6 place-items-center" onClick={()=>setIndex(i)}>
            <span className={`h-1.5 rounded-full transition-all ${i===current?"w-5 bg-orange-400":"w-1.5 bg-white/55"}`}/>
          </button>)}
          <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-white/10"
            aria-label={paused?tr("Phát","Play","再生"):tr("Tạm dừng","Pause","一時停止")} onClick={()=>setPaused(v=>!v)}>
            {paused?<Play size={15}/>:<Pause size={15}/>}
          </button>
        </div>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="inset-0 m-auto h-fit max-h-[85dvh] w-[min(92vw,28rem)] space-y-4 rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">{offer.title}</DialogTitle>
            <button type="button" aria-label={tr("Đóng","Close","閉じる")} className="grid size-9 place-items-center rounded-full hover:bg-muted" onClick={()=>setOpen(false)}><X size={18}/></button>
          </div>
          <strong className="block text-4xl text-primary-text">{offer.rate}</strong>
          <p className="flex items-center gap-2 text-sm"><Clock3 size={16}/>{offer.validity}</p>
          <h3 className="font-semibold">{tr("Điều kiện áp dụng","Offer terms","適用条件")}</h3>
          <p className="text-sm leading-relaxed">{offer.terms}</p>
          {offer.price && <p className="font-semibold">{offer.price}</p>}
          {offer.rates && <dl className="divide-y rounded-xl bg-muted px-4">{offer.rates.map(({months,rate})=>
            <div key={months} className="flex justify-between py-2 text-sm"><dt>{months} {tr("tháng",months===1?"month":"months","か月")}</dt><dd className="font-bold">{rate}%</dd></div>)}</dl>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
