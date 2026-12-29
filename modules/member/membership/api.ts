import { coachingRequest } from "../workout/use-coaching";
import { manage } from "../classes/manage";
import { applyBooking, lookup } from "../classes/booking";
import { demoMember, demoTrainer, mark, validTarget, type Ticket } from "../classes/attendance";
import { useAuthStore } from "@/stores/auth-store";
import { day, midnight } from "../classes/schedule";
import { quote, type Account, type Command } from "./catalog";

export interface MembershipApi {
  issue(id: string, target: string): Promise<Ticket>;
  get(id: string): Promise<Account>;
  execute(id: string, revision: number, command: Command): Promise<Account>;
}

const storage = (id: string) => "faliz:account:v1:" + id;
const ticketKey = (id: string) => "faliz:qr:" + id;
function get(id: string): Account {
  if (!id) throw new Error("No member");
  const saved = localStorage.getItem(storage(id));
  if (saved) return JSON.parse(saved);
  const today = midnight(Date.now());
  const legacy: string[] = JSON.parse(localStorage.getItem("faliz:classes:v1:" + id) ?? "[]");
  const account: Account = {
    tier: "Plus", start: today - 30 * day, end: today + 60 * day, frozenAt: 0, trialUsed: true,
    passes: [{ id:"demo", name:"PT 1:1", count:12, expires:today + 45 * day }],
    bookings: Object.fromEntries(legacy.map(key => [key, "legacy"])), revision:0,
    history:[{date:today - 30 * day,title:"Plus · PT 1:1",amount:6960000}],
  };
  localStorage.setItem(storage(id), JSON.stringify(account));
  return account;
}

export const localMembership: MembershipApi = {
  async issue(id,target) {
    const actor = id.startsWith("showcase-") ? {id, role:"member"} : useAuthStore.getState().user;
    const a = get(id);
    const now = Date.now();
    if (actor?.role !== "member" || actor.id !== id || !validTarget(a,target,lookup(target,a),now)) throw new Error("Unavailable");
    const ticket = {code:crypto.randomUUID().slice(0,8).toUpperCase(), target, expires:now+120000, revision:a.revision};
    localStorage.setItem(ticketKey(id),JSON.stringify(ticket));
    return ticket;
  },
  async get(id) { return get(id); },
  async execute(id, revision, command) {
    const a = get(id);
    const date = Date.now();
    if (revision !== a.revision) throw new Error("Stale account");
    let title: string;
    let amount: number | undefined;
    if (typeof command === "string") {
      if (command === "freeze") {
        if (a.frozenAt || a.end <= date || a.tier === "Trial" ||
          Object.entries(a.bookings).some(([t,source]) => source === "plan" && Number(t) + 3600000 > date)) throw new Error("Unavailable");
        a.frozenAt = date;
      } else {
        if (!a.frozenAt) throw new Error("Not frozen");
        a.end += date - a.frozenAt;
        a.frozenAt = 0;
      }
      title = command === "freeze" ? "Freeze" : "Resume";
    } else if ("schedule" in command) {
      const actor = id.startsWith("showcase-") ? {id, role:"member"} : useAuthStore.getState().user;
      if (actor?.role !== "trainer" || actor.id !== "2" || id !== demoMember) throw new Error("Not assigned");
      title = manage(a,command,date);
    } else if ("attendance" in command) {
      const item = lookup(command.target,a);
      const actor = id.startsWith("showcase-") ? {id, role:"member"} : useAuthStore.getState().user;
      const trainer = actor?.role === "trainer" && actor.id === "2" && id === demoMember && item?.trainer === demoTrainer;
      if (command.attendance === "scan") {
        const ticket: Ticket | null = JSON.parse(localStorage.getItem(ticketKey(id)) ?? "null");
        if ((!trainer && !(actor?.role === "member" && actor.id === id)) ||
            !ticket || ticket.target !== command.target || ticket.expires <= date ||
            ticket.revision !== revision || ticket.code !== command.code) throw new Error("Invalid ticket");
      } else if (!trainer) throw new Error("Not assigned");
      title = mark(a,command,item,date);
    } else if ("session" in command) {
      const item = applyBooking(a,command,date);
      title = command.action + " · " + item.name + " · " + new Date(item.start).toLocaleString("vi-VN",{ timeZone:"Asia/Ho_Chi_Minh" });
    } else {
      const q = quote(a,command,date);
      if (!q) throw new Error("Invalid offer");
      if (command.tier) {
        if (a.end <= date || a.tier !== command.tier) a.start = date;
        a.tier = command.tier;
        a.end = q.expires;
        a.trialUsed ||= command.tier === "Trial";
      }
      if (q.product) {
        const product = q.product;
        let expires = date + product.days * day;
        let passId = "pass-" + a.revision;
        if (product.name.startsWith("PT ")) {
          const actor = id.startsWith("showcase-") ? {id,role:"member"} : useAuthStore.getState().user;
          if (actor?.role !== "member" || actor.id !== id || !command.purchaseId || !command.trainerId)
            throw new Error("Invalid PT order");
          passId = command.purchaseId;
          const result = await coachingRequest({
            action: "purchasePT", memberId: id, pass: passId, product: product.name, id: command.trainerId,
          }, id.startsWith("showcase-"));
          const contract = result.assignments.find(a => a.member === id && a.trainer === command.trainerId && a.expires > date);
          if (!contract) throw new Error("PT service inactive");
          expires = contract.expires;
          if (get(id).revision !== revision) throw new Error("Stale account");
        }
        a.passes.push({ id: passId, name: product.name, count: product.count, expires });
      }
      title = [command.tier,command.extra].filter(Boolean).join(" + ");
      amount = q.total;
    }
    a.history.unshift(amount === undefined ? {date,title} : {date,title,amount});
    a.revision++;
    localStorage.setItem(storage(id),JSON.stringify(a));
    return a;
  },
};

async function demoMembership<T>(body?: object): Promise<T> {
  const response = await fetch("/api/portfolio/membership", {
    cache: "no-store",
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export const membershipApi: MembershipApi = {
  get: id => id.startsWith("showcase-") ? demoMembership<Account>() : localMembership.get(id),
  issue: (id, target) => id.startsWith("showcase-")
    ? demoMembership<Ticket>({ target }) : localMembership.issue(id, target),
  execute: (id, revision, command) => id.startsWith("showcase-")
    ? demoMembership<Account>({ revision, command }) : localMembership.execute(id, revision, command),
};
