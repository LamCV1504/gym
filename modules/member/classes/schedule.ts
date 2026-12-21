export const day = 86400000;
export const hour = 3600000;
export const branches = ["District 7 Branch", "District 1 Branch"];
export const cancellationLead = 2 * hour;

// Midnight in Vietnam, represented as an absolute timestamp.
export function midnight(time: number) {
  return Math.floor((time + 7 * hour) / day) * day - 7 * hour;
}

export function monday(time: number) {
  return midnight(time) - ((new Date(midnight(time) + 7 * hour).getUTCDay() + 6) % 7) * day;
}

const programs = [
  ["Yoga Flow", "Mai Anh", "Studio A", "/gym1.jpg"],
  ["HIIT", "Minh Quân", "Studio B", "/log-in-background.jpg"],
  ["Pilates", "Hà My", "Studio A", "/gym1.jpg"],
  ["Strength Circuit", "Tuấn Anh", "Room B", "/log-in-background.jpg"],
  ["Zumba Dance", "Khánh Linh", "Studio C", "/gym1.jpg"],
  ["Core & Balance", "Gia Hân", "Room A", "/log-in-background.jpg"],
];

const serviceNames = ["Yoga", "HIIT", "Pilates", "Strength", "Dance", "Core", "PT 1:1", "PT Group", "Recovery"];
const catalog = [...programs,
  ["PT 1:1", "Minh Quân", "Zone A", "/gym1.jpg"],
  ["PT Group", "Tuấn Anh", "Zone B", "/log-in-background.jpg"],
  ["Recovery", "Mai Anh", "Room C", "/gym1.jpg"],
];

function seeded(date: number) {
  const seed = Math.floor(date / day);
  return [7.5, 17, 17.5, 10, 14].map((at, slot) => {
    const index = slot < 3 ? (seed + slot * 2) % programs.length : slot === 3 ? 6 : 7 + seed % 2;
    const [name, trainer, room, image] = catalog[index];
    const branch = branches[slot === 1 ? 1 : 0];
    const start = date + at * hour;
    const remaining = slot === 0 && seed % 4 === 0 ? 0 : 1 + (seed + slot * 3) % 9;
    return { id: String(start), start, end: start + hour, branch, name, trainer, room, image, service: serviceNames[index],
      remaining: index === 7 ? 3 : index >= 6 ? 1 : remaining };
  }).sort((a,b) => a.start - b.start);
}

export type Session = ReturnType<typeof seeded>[number];

export type Changes = Record<string, Session | null>;
export function sessions(date:number, changes:Changes = {}) {
  const base = seeded(date).filter(s => !(s.id in changes));
  const added = Object.values(changes).filter((s): s is Session => !!s && midnight(s.start) === date);
  return base.concat(added).sort((a,b)=>a.start-b.start);
}

export function status(item: Session, ids: string[], now: number) {
  if (now >= item.end) return "ended";
  if (now >= item.start) return "ongoing";
  if (ids.includes(item.id)) return item.start - now >= cancellationLead ? "cancel" : "locked";
  if (!item.remaining) return "full";
  if (ids.some(id => Number(id) < item.end && Number(id) + hour > item.start)) return "conflict";
  return "book";
}

export function format(time: number, locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Ho_Chi_Minh", ...options }).format(time);
}

export function timeRange(item: Session) {
  const clock = (t: number) => new Date(t + 7 * hour).toISOString().slice(11,16);
  return clock(item.start) + "–" + clock(item.end);
}
