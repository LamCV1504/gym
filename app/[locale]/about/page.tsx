import type { Locale } from "@/i18n/types";
import { LandingPage } from "@/modules/landing/landing-page";

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <LandingPage locale={locale} loginHref={`/${locale}/home`} dashboardLink />;
}
