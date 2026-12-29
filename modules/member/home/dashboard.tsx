"use client";

import { useContext } from "react";
import { Staff, PortfolioData } from "@/modules/portfolio/portfolio";

import { demoRole } from "@/modules/portfolio/identity";
import { MemberHome } from "@/modules/member/home/page";
import { TrainerHome } from "@/modules/trainer/home/page";
import { useMember } from "@/stores/demo-member";
import { useAuthStore } from "@/stores/auth-store";

export function DashboardHome() {
  // const user = useMember();
  const data = useContext(PortfolioData);
  const user = useAuthStore((s) => s.user);

  if (!user) return <MemberHome loading />;

  const role = user.id.startsWith("showcase-")
    ? demoRole(user.id.slice(9))
    : undefined;
  if (data && role && role !== "member")
    return <Staff manager={role === "branch-manager"} data={data} />;
  switch (user.role) {
    case "admin":
      return <div />;
    case "trainer":
      return <TrainerHome />;
    case "member":
      return <MemberHome />;
  }
}
