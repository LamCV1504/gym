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

export function MemberBreadcrumb({journal=false,detail,onBack,trainerTitle}:{
  trainerTitle?:string;journal?:boolean;detail?:string;onBack?:()=>void
}){
  const slot = useContext(BreadcrumbSlot);
  const [,locale,route]=usePathname().split("/");
  const tr = (vi:string, en:string, ja:string) => locale === "vi" ? vi : locale === "ja" ? ja : en;
  const account = tr("Tài khoản","Account","アカウント");
  const services = tr("Dịch vụ","Services","サービス");
  const explore = tr("Khám phá","Explore","探索");
  const pages: Record<string, [string, string]> = {
    workout: [
      tr("Tập luyện","Workout","トレーニング"),
      journal ? tr("Nhật ký hằng ngày","Daily Journal","日々の記録")
        : tr("Mục tiêu và giai đoạn","Goals & Phases","目標とフェーズ"),
    ],
    membership: [services, tr("Gói hội viên","Membership","会員プラン")],
    classes: [services, tr("Lớp học","Classes","クラス")],
    explore: [explore, tr("Thư viện bài tập","Exercise Library","エクササイズ一覧")],
    feeds: [explore, tr("Bảng tin","Feed","フィード")],
    profile: [account, tr("Hồ sơ","Profile","プロフィール")],
    settings: [account, tr("Cài đặt","Settings","設定")],
    login: [account, tr("Đăng nhập","Sign in","ログイン")],
    register: [account, tr("Đăng ký","Register","新規登録")],
    "forgot-password": [account, tr("Quên mật khẩu","Forgot password","パスワードの再設定")],
    member: [account, tr("Hội viên","Member","会員")],
  };
  if (trainerTitle) {
    const group = trainerTitle === "Dashboard" ? ""
      : trainerTitle === "My Clients" ? "Coaching"
      : ["Community","Messages"].includes(trainerTitle) ? "Connect" : "Classes";
    pages[route] = [group,trainerTitle];
  }
  if (!pages[route]) return null;
  const [group, title] = pages[route];
  const breadcrumb = <nav aria-label={tr("Đường dẫn điều hướng","Breadcrumb","パンくずリスト")}>
    <CardDescription className="flex flex-wrap items-center gap-2">
      {!trainerTitle&&<>
        <Link href={`/${locale}/home`}>{tr("Trang chủ","Home","ホーム")}</Link>
        <ChevronRight size={14} aria-hidden/>
      </>}
      {group&&<>{group}<ChevronRight size={14} aria-hidden/></>}
      {detail&&onBack?<><Button variant="link" size="sm" onClick={onBack}>{title}</Button>
        <ChevronRight size={14} aria-hidden/></>:null}
      <strong className="min-w-0 truncate" aria-current="page">{detail||title}</strong>
    </CardDescription>
  </nav>;
  return slot ? createPortal(breadcrumb, slot) : breadcrumb;
}
