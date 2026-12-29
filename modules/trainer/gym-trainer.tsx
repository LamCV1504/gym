"use client";
import { TrainerDashboard } from "./dashboard";
import { useRouter } from "next/navigation";
import { MemberBreadcrumb } from "@/components/layout/member-breadcrumb";
import { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  CalendarDays,
  Users,
  ClipboardCheck,
  MessagesSquare,
  LayoutDashboard,
  Dumbbell,
  Globe,
} from "lucide-react";

export type Client = { id: string; name: string; fitnessGoals?: string };
export type Session = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  availableSeats: number;
  cancelledAt: string | null;
};
type Booking = { id: string; user: Client; attendanceStatus: string | null };
type Post = { id: string; body: string; author: Client };
type Room = { subjectId: string; name: string; kind: string };
type Summary = {
  workouts: number;
  trainingDays: number;
  sets: number;
  totalVolumeKg: number;
};
type Membership = { status: string; package?: { name: string } };
const tabs = [
  ["Dashboard", LayoutDashboard],
  ["My Clients", Users],
  ["My Schedule", CalendarDays],
  ["My Classes", Dumbbell],
  ["Attendance", ClipboardCheck],
  ["Community", Globe],
  ["Messages", MessagesSquare],
] as const;
const local = (s: string) => {
  const d = new Date(s);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
const date = (s: string) =>
  new Date(s).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
const row = "flex flex-wrap items-center gap-3 border-t py-4";
function createApi(endpoint: string) {
  async function request<T>(
    path: string,
    method = "GET",
    payload?: unknown,
    after?: string,
  ): Promise<T> {
    const body = JSON.stringify({ action: "trainer", path, method, payload, after });
    let r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    // A missed service-worker request can reach Next's HTML fallback.
    if (!r.headers.get("content-type")?.includes("application/json")) {
      if (endpoint === "/api/portfolio/trainer") {
        const { resolveTrainerDemo } = await import("../portfolio/trainer-handler");
        r = resolveTrainerDemo(JSON.parse(body));
      } else {
        throw Error(r.status === 401 ? "Session expired" : "Gym API unavailable (" + r.status + ").");
      }
    }
    const data = await r.json().catch(() => {
      throw Error("Invalid response from the gym API.");
    });
    if (!r.ok)
      throw Error(
        r.status === 401
          ? "Session expired"
          : typeof data?.message === "string"
            ? data.message
            : "Request failed (" + r.status + ").",
      );
    return data;
  }
  async function list<T>(path: string) {
    const rows: T[] = [];
    let cursor: string | undefined;
    do {
      const page: { items: T[]; nextCursor?: string } = await request(
        path,
        "GET",
        undefined,
        cursor,
      );
      rows.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return rows;
  }
  return { request, list };
}
const liveApi = createApi("/api/gym");
const previewApi = createApi("/api/portfolio/trainer");
export function GymTrainer({
  demoTab,
  initialId = "",
  profile,
  expired,
}: {
  profile: { name: string; branchId: string | null };
  demoTab?: string;
  initialId?: string;
  expired: () => void;
}) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const { request, list } = demoTab ? previewApi : liveApi;
  const [tab, go] = useState(demoTab ?? "Dashboard");
  const [clients, setClients] = useState<Client[]>([]);
  const [classes, setClasses] = useState<Session[]>([]);
  const router = useRouter();
  const [selected, select] = useState(initialId);
  const [search, filter] = useState("");
  const [day, setDay] = useState(() =>
    local(new Date().toISOString()).slice(0, 10),
  );
  const [editing, edit] = useState<Session | "new">();
  const [detail, show] = useState<{
    summary: Summary;
    membership: Membership;
  }>();
  const [bookings, roster] = useState<Booking[]>([]);
  const [posts, feed] = useState<Post[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [kind, setKind] = useState("trainer");
  const [busy, setBusy] = useState(true);
  const [error, fail] = useState("");
  const [revision, refresh] = useState(0);
  const roomPath = "/chat/rooms/" + kind;
  const thread = roomPath + "/" + selected + "/messages";
  const attendance = tab === "Attendance",
    messages = tab === "Messages",
    community = tab === "Community";
  const session = classes.find((c) => c.id === selected);
  function navigate(name: string, id = "") {
    if (demoTab && name !== tab) {
      const target: Record<string, string> = {
        "My Clients": "clients",
        "My Classes": "classes",
        "My Schedule": "schedule",
        Attendance: "attendance",
      };
      if (target[name]) {
        router.push(
          "?pt=" + target[name] + (id ? "&id=" + encodeURIComponent(id) : ""),
        );
        return;
      }
    }
    go(name);
    select(id);
    edit(undefined);
    show(undefined);
    roster([]);
    feed([]);
    filter("");
    setBusy(true);
    refresh((v) => v + 1);
  }
  useEffect(() => {
    let active = true;
    async function load() {
      if (messages) {
        const rooms = await list<Room>(roomPath);
        if (active) setRooms(rooms);
        if (selected) {
          const history = await list<Post>(thread);
          if (active) feed(history);
        }
      } else if (community) {
        const result = await request<{ items: Post[] }>("/community/feed");
        if (active) feed(result.items);
      } else {
        if (tab === "Dashboard" || tab === "My Clients") {
          const people = await list<Client>("/members");
          if (active) setClients(people);
          if (selected && tab === "My Clients") {
            const summary = await request<Summary>(
              "/members/" + selected + "/workout-summary",
            );
            const membership = await request<Membership>(
              "/members/" + selected + "/membership",
            );
            if (active) show({ summary, membership });
          }
        }
        if (tab !== "My Clients") {
          const items = await list<Session>("/classes/managed");
          if (active)
            setClasses(
              items.sort(
                (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
              ),
            );
          if (attendance && selected) {
            const rows = await list<Booking>(
              "/classes/" + selected + "/roster",
            );
            if (active) roster(rows);
          }
        }
      }
    }
    const timer = setTimeout(() => {
      fail("");
      load()
        .catch((e) => {
          if (active) {
            if (e.message === "Session expired") expired();
            else fail(e.message);
          }
        })
        .finally(() => {
          if (active) setBusy(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    tab,
    revision,
    selected,
    roomPath,
    thread,
    attendance,
    community,
    messages,
    request,
    list,
    expired,
  ]);
  async function save(
    path: string,
    payload: unknown,
    method = "POST",
    form?: HTMLFormElement,
  ) {
    setBusy(true);
    fail("");
    try {
      await request(path, method, payload);
      form?.reset();
      edit(undefined);
      refresh((v) => v + 1);
    } catch (e) {
      setBusy(false);
      if (e instanceof Error && e.message === "Session expired") expired();
      else fail(e instanceof Error ? e.message : "Could not save.");
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const startsAt = new Date(String(fields.get("start"))),
      endsAt = new Date(String(fields.get("end")));
    if (endsAt <= startsAt) return fail("End time must be after start time.");
    const values = {
      title: fields.get("title"),
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      capacity: Number(fields.get("capacity")),
    };
    if (editing === "new")
      void save("/classes", { ...values, branchId: profile.branchId });
    else if (editing) void save("/classes/" + editing.id, values, "PATCH");
  }
  const current = editing === "new" ? undefined : editing;
  const active = classes.filter((c) => !c.cancelledAt);
  const displayed =
    tab === "My Schedule"
      ? active.filter((c) => local(c.startsAt).startsWith(day))
      : attendance
        ? active
        : classes;
  return (
    <div
      className={
        demoTab ? "pb-12" : "grid gap-6 pb-12 lg:grid-cols-[215px_1fr]"
      }
    >
      {!demoTab && (
        <aside>
          <p className="mb-4 text-sm text-muted-foreground">
            Personal Trainer · {profile.name}
          </p>
          <nav className="flex gap-1 overflow-auto lg:flex-col">
            {tabs.map(([name, Icon]) => (
              <Button
                key={name}
                className="justify-start"
                variant={tab === name ? "default" : "ghost"}
                disabled={busy}
                onClick={() => navigate(name)}
              >
                <Icon />
                {name}
              </Button>
            ))}
          </nav>
        </aside>
      )}
      <section className="min-w-0 space-y-5">
        <MemberBreadcrumb trainerTitle={tab} />
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {busy && <p role="status">Loading…</p>}
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {tab === "Dashboard" ? (
            !busy &&
            !error && (
              <TrainerDashboard
                now={now}
                classes={classes}
                clients={clients}
                request={request}
                open={navigate}
              />
            )
          ) : tab === "My Clients" ? (
            <>
              <Input
                placeholder="Search clients"
                aria-label="Search clients"
                value={search}
                onChange={(e) => filter(e.target.value)}
              />
              {clients
                .filter((c) =>
                  c.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((c) => (
                  <Card key={c.id} className="gap-3 p-5">
                    <button
                      className="flex justify-between text-left font-semibold"
                      onClick={() =>
                        navigate(tab, selected === c.id ? "" : c.id)
                      }
                    >
                      {c.name}
                      <span>{selected === c.id ? "−" : "+"}</span>
                    </button>
                    {selected === c.id && detail && (
                      <>
                        <p>{c.fitnessGoals}</p>
                        <p>
                          Membership · {detail.membership.package?.name}{" "}
                          {detail.membership.status}
                        </p>
                        <p>
                          Last 30 days · {detail.summary.workouts} workouts ·{" "}
                          {detail.summary.trainingDays} days ·{" "}
                          {detail.summary.sets} sets ·{" "}
                          {detail.summary.totalVolumeKg} kg volume
                        </p>
                      </>
                    )}
                  </Card>
                ))}
              {!busy && !clients.length && <p>No assigned clients.</p>}
            </>
          ) : messages || community ? (
            <>
              {messages && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {["trainer", "class", "branch", "followers"].map((k) => (
                      <Button
                        key={k}
                        variant={kind === k ? "default" : "outline"}
                        onClick={() => {
                          setKind(k);
                          setRooms([]);
                          navigate(tab);
                        }}
                      >
                        {k}
                      </Button>
                    ))}
                  </div>
                  {rooms.map((r) => (
                    <Button
                      key={r.subjectId}
                      variant={selected === r.subjectId ? "default" : "outline"}
                      onClick={() => navigate(tab, r.subjectId)}
                    >
                      {r.name}
                    </Button>
                  ))}
                  {!busy && !rooms.length && <p>No rooms available.</p>}
                </>
              )}
              {(community || selected) && (
                <Card className="gap-2 p-5">
                  {posts.map((p) => (
                    <p key={p.id} className="wrap-anywhere border-b py-3">
                      <strong>{p.author?.name}</strong> · {p.body}
                    </p>
                  ))}
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const body = new FormData(e.currentTarget).get("body");
                      void save(
                        messages ? thread : "/community/posts",
                        messages
                          ? { body, clientMessageId: crypto.randomUUID() }
                          : { body },
                        "POST",
                        e.currentTarget,
                      );
                    }}
                  >
                    <Input
                      name="body"
                      required
                      maxLength={2000}
                      placeholder={messages ? "Message" : "Share an update"}
                    />
                    <Button type="submit">{messages ? "Send" : "Post"}</Button>
                  </form>
                </Card>
              )}
            </>
          ) : (
            <>
              {tab === "My Schedule" && (
                <Input
                  type="date"
                  aria-label="Schedule date"
                  value={day}
                  min={local(new Date(now - 13 * 86400000).toISOString()).slice(
                    0,
                    10,
                  )}
                  max={local(new Date(now + 59 * 86400000).toISOString()).slice(
                    0,
                    10,
                  )}
                  onChange={(e) => setDay(e.target.value)}
                />
              )}
              {tab === "My Classes" &&
                !editing &&
                (profile.branchId ? (
                  <Button onClick={() => edit("new")}>+ New class</Button>
                ) : (
                  <p>No branch assigned.</p>
                ))}
              {editing && (
                <form
                  key={current?.id ?? "new"}
                  onSubmit={submit}
                  className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2"
                >
                  <label>
                    Class title
                    <Input
                      name="title"
                      required
                      maxLength={100}
                      defaultValue={current?.title}
                    />
                  </label>
                  <label>
                    Capacity
                    <Input
                      name="capacity"
                      type="number"
                      min={1}
                      max={500}
                      required
                      defaultValue={current?.capacity ?? 10}
                    />
                  </label>
                  <label>
                    Starts
                    <Input
                      name="start"
                      type="datetime-local"
                      required
                      defaultValue={current && local(current.startsAt)}
                    />
                  </label>
                  <label>
                    Ends
                    <Input
                      name="end"
                      type="datetime-local"
                      required
                      defaultValue={current && local(current.endsAt)}
                    />
                  </label>
                  <Button type="submit">Save class</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => edit(undefined)}
                  >
                    Close
                  </Button>
                </form>
              )}
              {attendance && session && (
                <Card className="p-5">
                  <h2 className="font-semibold">
                    {session.title} · {date(session.startsAt)}
                  </h2>
                  {!bookings.length && !busy && "No bookings."}
                  {bookings.map((b) => (
                    <div key={b.id} className={row}>
                      <strong className="flex-1">{b.user.name}</strong>
                      {b.attendanceStatus ? (
                        <select
                          aria-label={b.user.name}
                          className="rounded-lg border bg-card p-2"
                          disabled={Date.parse(session.startsAt) > now}
                          value={b.attendanceStatus}
                          onChange={(e) =>
                            save(
                              "/classes/" +
                                selected +
                                "/roster/" +
                                b.id +
                                "/attendance",
                              { status: e.target.value },
                              "PATCH",
                            )
                          }
                        >
                          {[
                            "PENDING",
                            "PRESENT",
                            "LATE",
                            "ABSENT",
                            "EXCUSED",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        "Cancelled"
                      )}
                    </div>
                  ))}
                </Card>
              )}
              {!busy && !displayed.length && <p>No classes in this period.</p>}
              {displayed.map((c) => (
                <div key={c.id} className={row}>
                  <div className="min-w-40 flex-1">
                    <strong>{c.title}</strong>
                    <p className="text-sm text-muted-foreground">
                      {date(c.startsAt)} ·{" "}
                      {c.cancelledAt
                        ? "Cancelled"
                        : c.capacity -
                          c.availableSeats +
                          "/" +
                          c.capacity +
                          " booked"}
                    </p>
                  </div>
                  {!c.cancelledAt && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => navigate("Attendance", c.id)}
                      >
                        Roster
                      </Button>
                      {tab === "My Classes" && Date.parse(c.startsAt) > now && (
                        <>
                          <Button variant="outline" onClick={() => edit(c)}>
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => {
                              if (confirm("Cancel " + c.title + "?"))
                                void save("/classes/" + c.id + "/cancel", {});
                            }}
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              ))}
            </>
          )}
        </fieldset>
      </section>
    </div>
  );
}
