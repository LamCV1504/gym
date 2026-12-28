import { DemoLink } from "@/modules/portfolio/demo-link";
import {AccountForm} from "@/components/account-form";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/types";
import { messages } from "../login/messages";
import { AuthCard } from "../login/auth-card";

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const hostedUrl = process.env.AUTH_REGISTRATION_URL;
  if (hostedUrl) redirect(hostedUrl);
  const t = messages[locale];
  return (
    <AuthCard title={t.register} description={t.registerInfo}>
      <AccountForm action="register" locale={locale}/>
      <DemoLink locale={locale}/>
    </AuthCard>
  );
}
