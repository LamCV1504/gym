// Side-view silhouettes identify each movement without implying a video thumbnail exists.
const poses = {
  benchPress: { head:[12,36], body:"M19 38H39L48 45V56 M23 38V16", muscles:"M20 37H28 M23 33V25", gear:"M6 43H42M11 44V58M37 44V58M8 14H39M11 9V19M36 9V19" },
  inclinePress: { head:[12,23], body:"M17 29L34 43H47L51 56 M22 32V13", muscles:"M19 30L26 36M22 27V20",gear:"M6 26L29 48H46M34 48V58M14 12H30M15 8V16M29 8V16" },
  shoulderPress: { head:[32,18],body:"M32 26V42L22 55M32 42L42 55M15 8V22L32 28L49 22V8", muscles:"M24 25L29 27M35 27L40 25",gear:"M8 7H22M9 4V10M21 4V10M42 7H56M43 4V10M55 4V10" },
  lateralRaise: {head:[32,13],body:"M32 21V39L24 56M32 39L40 56M8 25L32 23L56 25",muscles:"M20 24L28 23M36 23L44 24",gear:"M5 21H11M5 29H11M8 21V29M53 21H59M53 29H59M56 21V29"},
  pushdown: {head:[23,11],body:"M24 19L21 38L17 56M21 38L30 56M25 22L29 32L42 41",muscles:"M25 23L29 31",gear:"M54 56V6H44L42 41M36 41H48"},
  pulldown: {head:[31,22],body:"M31 29V43L19 45V56M31 29L13 25L17 13M31 29L49 25L45 13",muscles:"M27 29L30 36M35 29L32 36",gear:"M32 3V11M10 14L32 11L54 14M21 48H42M34 48V58"},
  cableRow: {head:[15,17],body:"M17 25L14 42L34 37L48 46M18 27L28 33L39 29",muscles:"M17 26L15 36",gear:"M5 47H30M39 29H56V12M56 29V53M47 51L52 40"},
  row: {head:[15,20],body:"M21 24L42 34L36 45L44 56M22 26L15 43M27 27L38 19L34 35",muscles:"M23 24L34 30",gear:"M6 46H24M10 46V57M28 36H40M29 32V40M39 32V40"},
  facePull: {head:[17,15],body:"M19 23L23 40L14 56M23 40L32 56M20 25L9 25L29 16",muscles:"M13 25H20",gear:"M29 16L55 12V57M26 11L31 21"},
  curl: {head:[25,11],body:"M25 19V39L19 56M25 39L33 56M26 22L31 35L43 23",muscles:"M27 24L31 32",gear:"M36 22H50M37 18V26M49 18V26"},
  deadlift: {head:[43,12],body:"M38 19L18 32L32 40L29 55H39M38 19L38 45",muscles:"M20 32L31 40M25 27L35 21",gear:"M14 46H57M17 38V54M21 40V52M50 40V52M54 38V54"},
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
      <path d={muscles} fill="none" stroke="var(--exercise-color, var(--primary))" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
