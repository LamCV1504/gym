import { DemoLink } from "@/modules/portfolio/demo-link";
import Link from "next/link";
import type { Locale } from "@/i18n/types";
import { AuthCard } from "./auth-card";
import { LoginForm } from "./components/login-form";
import { messages } from "./messages";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return { title: `${messages[locale].login} | FALIZ Gym`, robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: Props & {searchParams: Promise<{google?: string}>}) {
  const { locale } = await params;
  const { google } = await searchParams;
  const t = messages[locale];
  return (
    <AuthCard title={t.heading} description={t.subtitle}>
      <LoginForm locale={locale} googleUrl={process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? `/api/auth/google?start=1&locale=${locale}` : process.env.AUTH_GOOGLE_START_URL}
        initialError={google === "failed" ? ({vi:"Đăng nhập Google không thành công. Vui lòng thử lại.",en:"Google sign-in failed. Please try again.",ja:"Google ログインに失敗しました。もう一度お試しください。"})[locale] : google === "unavailable" ? t.googleUnavailable : ""} />
      <p className="mt-6 text-center text-sm">{t.noAccount}{" "}
        <Link href={`/${locale}/register`} className="font-semibold text-primary-text hover:underline">{t.register}</Link>
      </p>
      <DemoLink locale={locale}/>
    </AuthCard>
  );
}
