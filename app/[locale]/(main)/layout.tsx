import { demoRole } from "@/modules/portfolio/identity";
import { DemoDashboard } from "@/modules/portfolio/dashboard";
import { cookies } from "next/headers";
import {
  DashboardLayout,
  MemberShell,
} from "@/components/layout/dashboard-layout";
import { sessionUser } from "@/lib/member-session";
import { memberProfile } from "@/lib/member-profile";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = sessionUser((await cookies()).get("accessToken")?.value);

  const role = demoRole((await cookies()).get("falizDemo")?.value);
  if (!session && role)
    return <DemoDashboard role={role}>{children}</DemoDashboard>;
  return session ? (
    <DashboardLayout session={session} preferences={memberProfile(session)}>
      {children}
    </DashboardLayout>
  ) : (
    children
  );
}
