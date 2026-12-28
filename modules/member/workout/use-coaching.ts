"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMember } from "@/stores/demo-member";
import type { CoachingData, Command } from "./coaching";

export async function coachingRequest(command?: Command): Promise<CoachingData> {
  const response = await fetch("/api/coaching", {
    cache: "no-store",
    ...(command
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command) }
      : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error ?? "Không tải được dữ liệu PT.");
  return payload;
}
export function useCoaching() {
  const user = useMember();
  const demo = user?.id.startsWith("showcase-");
  const client = useQueryClient();
  const queryKey = ["coaching", user?.role, user?.id];
  const query = useQuery({
    queryKey,
    queryFn: () => coachingRequest(),
    enabled: !!user && !demo,
    refetchInterval: 15000,
    retry: 1,
  });
  const mutation = useMutation({
    mutationFn: (action: Command) => coachingRequest(action),
    onSuccess: (data) => client.setQueryData(queryKey, data),
    onError: () => client.invalidateQueries({ queryKey }),
  });
  return {
    data: demo ? {plans:[], assignments:[]} as CoachingData : query.data,
    loading: !demo && query.isPending,
    error: mutation.error?.message ?? query.error?.message,
    pending: mutation.isPending,
    run: async (cmd: Command) => demo ? null : mutation.mutateAsync(cmd).catch(() => null),
  };
}
export type Coaching = ReturnType<typeof useCoaching>;
