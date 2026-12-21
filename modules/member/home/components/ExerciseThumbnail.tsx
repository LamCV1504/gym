// Side-view silhouettes identify each movement without implying a video thumbnail exists.
const poses = {
  squat: { head: [27, 11], body: "M27 19 34 35 19 42 25 56 M30 24 16 24", muscles: "M32 35 21 41 M28 29 33 34", gear: "M12 21h37 M14 17v8 M47 17v8" },
  legPress: { head: [14, 30], body: "M20 36 32 44 38 33 51 24 M22 40 31 42", muscles: "M32 43 38 34", gear: "M9 40 28 53h15 M44 17l13 15 M43 17l-5 5 M57 30l-5 6" },
  lunges: { head: [31, 9], body: "M31 17 30 36 17 36 16 54 M30 36 40 51 53 53 M32 19 39 30 39 36", muscles: "M28 36 18 36 M33 40 38 49", gear: "M33 37h12 M34 34v6 M44 34v6" },
  legCurl: { head: [12, 30], body: "M19 35 29 38 47 39 49 26 45 19 M22 37 16 43", muscles: "M32 39 45 39", gear: "M10 45h40 M16 45v10 M46 45v10 M46 26h9" },
  calfRaise: { head: [30, 9], body: "M30 17 31 35 34 48 29 52 38 53 M30 21 42 25 48 20", muscles: "M33 41 34 48", gear: "M23 56h24 M44 19h11 M46 15v8 M53 15v8" },
  hipThrust: { head: [13, 24], body: "M19 30 35 31 46 27 50 48 56 48 M26 31 34 35", muscles: "M31 31 37 31", gear: "M8 35h15 M11 35v17 M36 24v15 M31 24h10 M31 39h10" },
  plank: { head: [15, 24], body: "M20 31 36 34 52 40 56 48 M23 32 21 47 12 47", muscles: "M26 32 36 34", gear: "M8 53h50" },
} as const;

export type ExerciseKey = keyof typeof poses;

export function ExerciseThumbnail({ name }: { name: ExerciseKey }) {
  const { head, body, muscles, gear } = poses[name];
  return (
    <svg viewBox="0 0 64 64" className="size-12 shrink-0 rounded-lg bg-background/45 text-foreground/75 sm:size-15" aria-hidden>
      <path d={gear} fill="none" stroke="currentColor" opacity=".5" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx={head[0]} cy={head[1]} r="4.5" fill="currentColor" />
      <path d={body} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={muscles} fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
