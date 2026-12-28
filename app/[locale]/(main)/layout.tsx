import { cookies } from "next/headers";
import { MemberShell } from "@/components/layout/dashboard-layout";
import {sessionUser} from "@/lib/member-session";
import {memberProfile} from "@/lib/member-profile";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = sessionUser((await cookies()).get("accessToken")?.value);

  return <MemberShell account={session ? {session, preferences:memberProfile(session)} : null}>{children}</MemberShell>;
}
