"use client";

import { BarChart, Bar, XAxis, ResponsiveContainer, Cell } from "recharts";

const data = Array.from({ length: 24 }, (_, i) => ({
  hour: i,
  value: Math.floor(Math.random() * 100),
}));

const getColor = (value: number) => {
  if (value < 30) return "color-mix(in oklab, var(--foreground) 40%, transparent)";
  if (value < 70) return "color-mix(in oklab, var(--foreground) 70%, transparent)";
  return "var(--foreground)";
};

export function GymCrowd24hChart() {
  const currentHour = new Date().getHours();

  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis
            dataKey="hour"
            tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(h) => `${h}`}
            interval={2}
          />

          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => {
              const isNow = entry.hour === currentHour;

              return (
                <Cell
                  key={index}
                  fill={getColor(entry.value)}
                  stroke={isNow ? "var(--primary)" : "none"}
                  strokeWidth={isNow ? 2 : 0}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
