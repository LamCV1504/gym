"use client";

import { useContext } from "react";
import {BranchDemo} from "@/modules/portfolio/branch-demo";
import { PortfolioData } from "@/modules/portfolio/portfolio";

import { demoRole } from "@/modules/portfolio/identity";
import { MemberHome } from "@/modules/member/home/page";
import { TrainerWorkspace } from "@/modules/trainer/workspace";
import { useMember } from "@/stores/demo-member";

export function DashboardHome() {
  const data = useContext(PortfolioData);
  const user = useMember();

  if (!user) return <MemberHome loading />;

  const role = user.id.startsWith("showcase-")
    ? demoRole(user.id.slice(9))
    : undefined;
  if (data && (role === "branch-manager" || role==="staff"))
    return <BranchDemo manager={role==="branch-manager"} data={data} />;
  switch (user.role) {
    case "admin":
      return <div />;
    case "trainer":
      return <TrainerWorkspace />;
    case "member":
      return <MemberHome />;
  }
}
