"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMember } from "@/stores/demo-member";
import { membershipApi } from "./api";
import type { Command } from "./catalog";

export function useMembership() {
  const user = useMember();
  const id = user?.role === "member" ? user.id : "";
  const client = useQueryClient();
  const queryKey = ["membership", id];
  const query = useQuery({ queryKey, enabled: !!id, queryFn: () => membershipApi.get(id), retry:false, refetchInterval:15000 });
  const mutation = useMutation({
    mutationFn: (command: Command) => membershipApi.execute(id, query.data?.revision ?? -1, command),
    onSuccess: data => client.setQueryData(queryKey, data),
    onError: () => client.invalidateQueries({ queryKey }),
  });
  return { query, mutation, user };
}
