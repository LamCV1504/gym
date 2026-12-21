import Link from "next/link";
import {AccountForm} from "@/components/account-form";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/types";
import { messages } from "../login/messages";
import { AuthCard } from "../login/auth-card";

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const hostedUrl = process.env.AUTH_PASSWORD_RECOVERY_URL;
  if (hostedUrl) redirect(hostedUrl);
  const t = messages[locale];
  return (
    <AuthCard title={t.recovery} description={t.recoveryInfo}>
      <AccountForm action="reset" locale={locale}/>
      <div className="flex flex-col items-center gap-4 text-primary-text underline">
        <Link href={`/${locale}/home#branches`}>{t.branches}</Link>
        <Link href={`/${locale}/login`}>{t.back}</Link>
      </div>
    </AuthCard>
  );
}
