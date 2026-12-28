"use client";
import Link from "@/components/layout/member-link";
import { useParams } from "next/navigation";
import { useMembership } from "../membership/use-membership";

export function CurrentPlanCard() {
  const { query } = useMembership();
  const { locale } = useParams();
  return <Link href={`/${locale}/membership?tab=plans`} className="m-3 rounded-xl border p-4 text-sm hover:bg-muted">
    {locale === "vi" ? "Gói hiện tại" : locale === "ja" ? "プラン" : "Current plan"}
    <strong className="block text-primary-text">{query.data?.tier ?? "…"}</strong>
  </Link>;
}
