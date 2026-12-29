"use client";
import { MemberBreadcrumb } from "@/components/layout/member-breadcrumb";
import { useContext, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useMember } from "@/stores/demo-member";
import { PortfolioData } from "@/modules/portfolio/portfolio";
import { useCoaching } from "@/modules/member/workout/use-coaching";
import { Conversation, useChatHistory } from "@/modules/chat/conversation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClientPlans, DemoAttendance } from "./home/page";

import { GymTrainer } from "./gym-trainer";
const reloadDemo = () => location.reload();
function Inbox() {
  const store = useChatHistory();
  const [id, select] = useState("");
  const room = store.items.find((x) => x.id === id) ?? store.items[0];
  return (
    <Card className="p-4">
      <div className="flex flex-wrap gap-2">
        {store.items.map((x) => (
          <Button
            key={x.id}
            variant={room === x ? "default" : "outline"}
            onClick={() => select(x.id)}
          >
            {x.name}
          </Button>
        ))}
      </div>
      {room ? (
        <div className="flex h-[55vh] flex-col">
          <Conversation key={room.id} chat={room} store={store} />
        </div>
      ) : store.ready ? (
        "No conversations yet."
      ) : (
        "Connecting…"
      )}
    </Card>
  );
}

function Overview({ schedule }: { schedule: boolean }) {
  const api = useCoaching();
  const local = useMember()?.id === "2";
  const plans = api.data?.plans.filter((p) => !p.retired && !p.closed) ?? [];
  const changes = plans.filter((p) => p.decision === "changes");
  const people = new Map(
    api.data?.assignments.map((a) => [a.member, a.memberName]),
  );
  const agenda = local ? (
    <DemoAttendance overview={!schedule} />
  ) : (
    <Card className="p-5">
      Class scheduling is available with a gym-be trainer account.
    </Card>
  );
  if (schedule) return agenda;
  return (
    <>
      {api.error && <p role="alert">{api.error}</p>}
      <Card variant="featured" className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Coaching overview</h2>
          <Link href="?pt=messages" className="text-primary-text">
            Open inbox ?
          </Link>
        </div>
        <Link
          href="?pt=clients"
          className="grid grid-cols-3 divide-x border-t pt-4 text-center"
        >
          {[
            ["My clients", people.size],
            ["Open plans", plans.length],
            ["Changes requested", changes.length],
          ].map(([label, count]) => (
            <div key={label} className="px-1">
              <strong className="block text-xl">
                {api.loading || api.error ? "?" : count}
              </strong>
              {label}
            </div>
          ))}
        </Link>
      </Card>
      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="space-y-4">
          <div className="flex justify-between">
            <h2 className="font-semibold">Today?s schedule</h2>
            <Link href="?pt=schedule">Full schedule ?</Link>
          </div>
          {agenda}
        </section>
        <Card className="px-5">
          <Link href="?pt=clients" className="font-semibold">
            My clients ?
          </Link>
          {[...people].slice(0, 5).map(([id, name]) => (
            <div className="border-t pt-3" key={id}>
              {name}
              {changes.some((p) =>
                api.data?.assignments.some(
                  (a) => a.id === p.assignment && a.member === id,
                ),
              ) && (
                <span className="block text-xs text-primary-text">
                  Changes requested
                </span>
              )}
            </div>
          ))}
          {!people.size && !api.loading && !api.error && "No assigned clients."}
        </Card>
      </div>
    </>
  );
}

export function TrainerWorkspace() {
  const params = useSearchParams();
  const tab = params.get("pt") ?? "";
  const id =
    tab === "clients" || tab === "attendance" ? (params.get("id") ?? "") : "";
  const data = useContext(PortfolioData);
  const user = useMember();
  const title =
    (
      {
        clients: "My Clients",
        schedule: "My Schedule",
        classes: "My Classes",
        attendance: "Attendance",
        messages: "Messages",
      } as Record<string, string>
    )[tab] ?? "Dashboard";
  if (user?.role !== "trainer") return null;
  if (data && tab !== "messages")
    return (
      <GymTrainer
        key={title + ":" + id}
        initialId={id}
        demoTab={title}
        profile={{ name: user.name, branchId: "demo" }}
        expired={reloadDemo}
      />
    );
  return (
    <section className="mx-auto max-w-5xl space-y-6 pb-12">
      <MemberBreadcrumb trainerTitle={title} />
      {tab === "messages" ? (
        <Inbox />
      ) : tab === "clients" ? (
        <ClientPlans />
      ) : tab === "attendance" || tab === "classes" ? (
        user.id === "2" ? (
          <DemoAttendance key={tab} attendance={tab === "attendance"} />
        ) : (
          <Card className="p-5">Sign in through gym-be to manage classes.</Card>
        )
      ) : (
        <Overview key={tab} schedule={tab === "schedule"} />
      )}
    </section>
  );
}
