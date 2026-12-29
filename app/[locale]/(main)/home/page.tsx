import { demoRole } from "@/modules/portfolio/identity";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LandingPage } from "@/modules/landing/landing-page";
import { landingPath, siteUrl } from "@/modules/landing/config";
import { DashboardHome } from "@/modules/member/home/dashboard";
import type { Locale } from "@/i18n/types";

const title = "FALIZ Gym | Phòng tập, lớp nhóm và huấn luyện cá nhân";
const description =
  "Khám phá FALIZ Gym, từ tập sức mạnh, cardio và lớp nhóm đến chương trình PT 1:1. Tìm hiểu gói hội viên và điểm tập tại TP. Hồ Chí Minh.";

export async function generateMetadata(): Promise<Metadata> {
  if (
    (await cookies()).get("accessToken")?.value ||
    demoRole((await cookies()).get("falizDemo")?.value)
  ) {
    return { title: "Trang hội viên | FALIZ Gym", robots: { index: false } };
  }

  const canonical = siteUrl ? new URL(landingPath, siteUrl) : undefined;

  return {
    title,
    description,
    ...(canonical && { alternates: { canonical } }),
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: "FALIZ Gym",
      title,
      description,
      ...(canonical && {
        url: canonical,
        images: [
          {
            url: new URL("/log-in-background.jpg", canonical),
            alt: "Không gian phòng tập với khu máy tập và tạ",
          },
        ],
      }),
    },
  };
}

export default async function HomePage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
  params: Promise<{ locale: Locale }>;
}) {
  if (
    (await cookies()).get("accessToken")?.value ||
    demoRole((await cookies()).get("falizDemo")?.value)
  ) {
    return <DashboardHome />;
  }

  const { locale } = await params;
  return <LandingPage loginHref={`/${locale}/login`} locale={locale} />;
}
