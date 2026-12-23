"use client";

import { format } from "date-fns";
import { DatePicker } from "@/components/ui/date-time-picker";

export function CalendarPopover() {
  return <DatePicker defaultValue={format(new Date(), "yyyy-MM-dd")} />;
}
