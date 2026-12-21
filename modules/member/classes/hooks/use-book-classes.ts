"use client";

import { useMembership } from "../../membership/use-membership";
import type { BookingCommand } from "../booking";

export function useBookClass() {
  const { query, mutation } = useMembership();
  async function commit(command: BookingCommand) {
    try {
      await mutation.mutateAsync(command);
      return true;
    } catch { return false; }
  }
  return { account:query.data, ids:Object.keys(query.data?.bookings ?? {}), enabled:!!query.data && !mutation.isPending, commit };
}
