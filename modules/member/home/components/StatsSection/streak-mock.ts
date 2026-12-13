export type ActivityType = "strength" | "cardio";

export type CheckIn = {
  date: string;
  activities: { type: ActivityType; calories: number }[];
};

export type HeatmapDay = {
  date: Date;
  key: string;
  checkIn?: CheckIn;
};

const DAYS_PER_WEEK = 7;

function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Fixed preview dates keep the mock calendar consistent on server and client.
const registrationDate = new Date(2026, 2, 1, 12);
const previewToday = new Date(2026, 11, 13, 12);
export const mockRegistrationDate = dateKey(registrationDate);
export const previewTodayKey = dateKey(previewToday);

const firstMonday = new Date(registrationDate);
firstMonday.setDate(registrationDate.getDate() - ((registrationDate.getDay() + 6) % 7));

const allWeeks: HeatmapDay[][] = [];
for (const weekStart = new Date(firstMonday); weekStart <= previewToday; weekStart.setDate(weekStart.getDate() + DAYS_PER_WEEK)) {
  const weekIndex = allWeeks.length;
  allWeeks.push(Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + dayIndex);
    const key = dateKey(date);
    const isPreviewToday = key === previewTodayKey;
    const checkedIn = isPreviewToday || [0, 1, 3, 4].includes(dayIndex) || (weekIndex % 3 === 0 && dayIndex === 5);

    if (key < mockRegistrationDate || key > previewTodayKey || !checkedIn) return { date, key };

    if (isPreviewToday) {
      return {
        date,
        key,
        checkIn: {
          date: key,
          activities: [
            { type: "strength" as const, calories: 260 },
            { type: "cardio" as const, calories: 180 },
          ],
        },
      };
    }

    const calories = [95, 210, 360, 540][(weekIndex + dayIndex) % 4];
    const session = (weekIndex + dayIndex) % 5;
    const activities: CheckIn["activities"] = session === 0
      ? [
          { type: "strength", calories: Math.round(calories * 0.6) },
          { type: "cardio", calories: calories - Math.round(calories * 0.6) },
        ]
      : [{ type: session % 2 === 0 ? "cardio" : "strength", calories }];

    return { date, key, checkIn: { date: key, activities } };
  }));
}

export const heatmapWeeks = allWeeks.slice(-12);
export const allCheckIns = allWeeks.flat().flatMap((day) => day.checkIn ? [day.checkIn] : []);
