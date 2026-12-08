import { cookies } from "next/headers";
import { DashboardLayout } from "@/components/layout/dashboard-layout";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = (await cookies()).get("accessToken")?.value;

  return session ? <DashboardLayout>{children}</DashboardLayout> : children;
}
