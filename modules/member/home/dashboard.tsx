"use client";

import { MemberHome } from "@/modules/member/home/page";
import { TrainerHome } from "@/modules/trainer/home/page";
import {useMember} from "@/stores/demo-member";

export function DashboardHome() {
  const user = useMember();

  if (!user) return <MemberHome loading />;

  switch (user.role) {
    case "admin":
      return <div />;
    case "trainer":
      return <TrainerHome />;
    case "member":
      return <MemberHome />;
  }
}
