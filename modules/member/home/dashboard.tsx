"use client";

import { MemberHome } from "@/modules/member/home/page";
import { TrainerHome } from "@/modules/trainer/home/page";
import { useAuthStore } from "@/stores/auth-store";

export function DashboardHome() {
  const user = useAuthStore((s) => s.user);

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
