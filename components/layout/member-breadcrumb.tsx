"use client";

import Link from "@/components/layout/member-link";
import {createContext, useContext} from "react";
import {createPortal} from "react-dom";
import {usePathname} from "next/navigation";
import {ChevronRight} from "lucide-react";
import {CardDescription} from "@/components/ui/card";
import {Button} from "@/components/ui/button";

export const BreadcrumbSlot = createContext<HTMLElement | null>(null);

export function scrollContentToTop() {
  document.getElementById("dashboard-content")?.scrollTo(0, 0);
}

export function MemberBreadcrumb({journal=false,detail,onBack}:{
  journal?:boolean;detail?:string;onBack?:()=>void
}){
  const slot = useContext(BreadcrumbSlot);
  const [,locale,route]=usePathname().split("/");
  const workout=route==="workout";
  if(!workout&&route!=="membership"&&route!=="classes"&&route!=="feeds"&&route!=="profile")return null;
  const tr = (vi:string, en:string, ja:string) => locale === "vi" ? vi : locale === "ja" ? ja : en;
  const title = route === "profile" ? tr("Hồ sơ","Profile","プロフィール") : route === "feeds" ? tr("Bảng tin","Feed","フィード") : workout
    ? journal ? tr("Nhật ký hằng ngày","Daily Journal","日々の記録") : tr("Mục tiêu và giai đoạn","Goals & Phases","目標とフェーズ")
    : route === "membership" ? tr("Gói hội viên","Membership","会員プラン") : tr("Lớp học","Classes","クラス");
  const breadcrumb = <nav aria-label={tr("Đường dẫn điều hướng","Breadcrumb","パンくずリスト")}>
    <CardDescription className="flex flex-wrap items-center gap-2">
      <Link href={`/${locale}/home`}>{tr("Trang chủ","Home","ホーム")}</Link>
      <ChevronRight size={14} aria-hidden/>
      {route === "profile" ? tr("Tài khoản","Account","アカウント") : route === "feeds" ? tr("Khám phá","Explore","探索") : workout ? tr("Tập luyện","Workout","トレーニング") : tr("Dịch vụ","Services","サービス")}
      <ChevronRight size={14} aria-hidden/>
      {detail&&onBack?<><Button variant="link" size="sm" onClick={onBack}>{title}</Button>
        <ChevronRight size={14} aria-hidden/></>:null}
      <strong className="min-w-0 truncate" aria-current="page">{detail||title}</strong>
    </CardDescription>
  </nav>;
  return slot ? createPortal(breadcrumb, slot) : breadcrumb;
}
