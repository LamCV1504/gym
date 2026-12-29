import { http, HttpResponse } from "msw";
import { sample } from "./data";

type TrainerCommand = {
  path: string;
  method: string;
  payload: {
    title: string;
    capacity: number;
    startsAt: string;
    endsAt: string;
    status: string;
  };
};

export function trainerHandler() {
  return http.post("/api/portfolio/trainer", async ({ request }) =>
    resolveTrainerDemo((await request.json()) as TrainerCommand),
  );
}

export function resolveTrainerDemo({ path, method, payload }: TrainerCommand) {
  const people = sample("pt").rows.map((r, i) => ({
    id: String(i),
    name: r.title,
    fitnessGoals: r.detail,
    workouts: r.value,
  }));
  const key = "faliz:pt:classes:" + new Date().toDateString();
  function seed() {
    return people.map((p, i) => {
      const start = new Date();
      start.setHours([7, 10, 15, 18][i], 0, 0, 0);
      if (!i && +start > Date.now()) start.setDate(start.getDate() - 1);
      return {
        id: p.id,
        title: p.fitnessGoals,
        startsAt: start.toISOString(),
        endsAt: new Date(+start + 3600000).toISOString(),
        capacity: 8,
        cancelledAt: null as string | null,
        bookings: people
          .slice(0, i + 1)
          .map((user) => ({ id: user.id, user, attendanceStatus: "PENDING" })),
      };
    });
  }
  const classes: ReturnType<typeof seed> =
    JSON.parse(sessionStorage.getItem(key) ?? "null") ?? seed();
  const [, resource, id, action, booking] = path.split("/");
  const json = HttpResponse.json;
  const missing = () => json({ message: "Not found" }, { status: 404 });
  if (resource === "members") {
    if (!id) return json({ items: people });
    const person = people.find((p) => p.id === id);
    if (!person) return missing();
    const n = person.workouts;
    return json(
      action === "membership"
        ? { status: "ACTIVE", package: { name: "PT 1:1" } }
        : {
            workouts: n,
            trainingDays: n,
            sets: n * 12,
            totalVolumeKg: n * 1800,
          },
    );
  }
  if (resource !== "classes") return missing();
  if (id === "managed")
    return json({
      items: classes.map(({ bookings, ...c }) => ({
        ...c,
        availableSeats: c.capacity - bookings.length,
      })),
    });
  const current = classes.find((c) => c.id === id);
  if (!id && method === "POST")
    classes.push({
      ...payload,
      id: crypto.randomUUID(),
      cancelledAt: null,
      bookings: [],
    });
  else if (!current) return missing();
  else if (action === "roster") {
    if (method === "GET")
      return json({
        items: current.bookings,
        attendanceSummary: {
          PENDING: current.bookings.filter(
            (b) => b.attendanceStatus === "PENDING",
          ).length,
        },
      });
    const entry = current.bookings.find((b) => b.id === booking);
    if (!entry) return missing();
    entry.attendanceStatus = payload.status;
  } else if (action === "cancel")
    current.cancelledAt = new Date().toISOString();
  else if (method === "PATCH") {
    if (payload.capacity < current.bookings.length)
      return json(
        { message: "Capacity is below the number of bookings." },
        { status: 409 },
      );
    Object.assign(current, payload);
  } else return missing();
  sessionStorage.setItem(key, JSON.stringify(classes));
  return json({ ok: true });
}
