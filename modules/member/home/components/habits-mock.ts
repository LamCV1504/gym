import { previewTodayKey } from "./StatsSection/streak-mock";

// Preview measurements and targets for the same day as the meal logs.
export const habitLogs = [
  { date: previewTodayKey, key: "sleep", value: 7.2, target: 8, unit: "h" },
  { date: previewTodayKey, key: "water", value: 2.1, target: 2.5, unit: "L" },
  { date: previewTodayKey, key: "steps", value: 7800, target: 10000, unit: "" },
  { date: previewTodayKey, key: "mobility", value: 10, target: 15, unit: "min" },
] as const;
