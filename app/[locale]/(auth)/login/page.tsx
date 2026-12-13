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

export default async function LoginPage({ params }: Props) {
  const { locale } = await params;
  const t = messages[locale];
  return (
    <AuthCard title={t.heading} description={t.subtitle}>
      <LoginForm locale={locale} googleUrl={process.env.AUTH_GOOGLE_START_URL} />
      <p className="mt-6 text-center text-sm">{t.noAccount}{" "}
        <Link href={`/${locale}/register`} className="font-semibold text-primary-text hover:underline">{t.register}</Link>
      </p>
    </AuthCard>
  );
}
