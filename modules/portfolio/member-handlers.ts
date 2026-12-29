import { http, HttpResponse } from "msw";
import { branches, day, midnight, sessions } from "../member/classes/schedule";
import { exercises } from "../member/explore/data/mockData";
import { localMembership } from "../member/membership/api";
import type { Command as MembershipCommand } from "../member/membership/catalog";
import type { CoachingData, Command } from "../member/workout/coaching";
import { demoJournal } from "../member/workout/demo";
import { workoutApi } from "../member/workout/model";
import { demoUser } from "./identity";
import { sample, type Role } from "./data";
import type { memberProfile } from "@/lib/member-profile";

export function memberHandlers(role: Role) {
  const user = demoUser(role);
  const { id } = user;
  const now = Date.now();
  const today = midnight(now);
  const journal = demoJournal(today);
  const profileKey = "faliz:demo:profile:" + id;
  const preferences: ReturnType<typeof memberProfile> = JSON.parse(sessionStorage.getItem(profileKey) ?? "null") ?? {
    profile: { ...user, email: role+"@example.com", yearOfBirth: 1998, height: 176,
      ...journal.body[today], bodyFat: journal.body[today].fat, goal: "gain_muscle",
      targetWeight: 69, chest: 98, hip: 94, arm: 34, thigh: 56 },
    revision: 0, locale: null, mode: null,
  };
  const trainers = [{id:"2", name:"Minh Quân"}, {id:"3", name:"Mai Anh"}];
  const coachingKey = "faliz:demo:coaching:" + id;
  const coaching: CoachingData = JSON.parse(localStorage.getItem(coachingKey) ?? "null") ?? {
    trainers, demoCheckout: true,
    assignments: [{id:"pt", trainer:"2", trainerName:trainers[0].name, member:id,
      memberName:preferences.profile.name, expires:today + 45*day}],
    plans: [{id:"next", assignment:"pt", version:1, decision:"pending", reviews:{},
      proposal: {
        goal:{...journal.goalDraft!, id:"next", source:"TRAINER", memberId:id, ptContractId:"pt",
          trainerName:trainers[0].name, trainerId:"2", end:journal.draft!.end},
        phases:[{...journal.draft!, id:"strength", goalId:"next"}],
      },
      messages:[{author:trainers[0].name, text:"Tuần tới mình tăng dần mức tạ nhé!", time:now-3600000}]}],
  };

  return [
    http.get("/api/portfolio/account", () => HttpResponse.json({
      ...sample(role), name:preferences.profile.name, preferences,
    })),
    http.patch("/api/portfolio/profile", async ({request}) => {
      const body = await request.json() as Partial<typeof preferences> & {name?:string; details?:object};
      if (body.name) {
        if (body.revision !== preferences.revision) return new HttpResponse(null,{status:409});
        Object.assign(preferences.profile, body.details, {name:body.name});
        preferences.revision++;
      }
      if (body.mode) preferences.mode = body.mode;
      if (body.locale) preferences.locale = body.locale;
      sessionStorage.setItem(profileKey, JSON.stringify(preferences));
      return HttpResponse.json(preferences);
    }),
    http.get("/api/portfolio/exercises", () => HttpResponse.json(exercises)),
    http.get("/api/portfolio/workout", () => {
      const key = "faliz:workout:v1:" + id;
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(journal));
      return HttpResponse.json(workoutApi.get(key));
    }),
    http.get("/api/portfolio/membership", async () => {
      const key = "faliz:account:v1:" + id;
      const account = await localMembership.get(id);
      if (!account.visits && !account.revision) {
        const booked = [today,today+day,today+2*day].flatMap(date => sessions(date))
          .filter(s => s.start > now && s.remaining && ["Yoga","HIIT","Dance","Core"].includes(s.service))
          .slice(0,2);
        account.bookings = Object.fromEntries(booked.map(s => [s.id,"plan"]));
        account.events = booked.map(s => ({action:"book",session:s.id,date:now-day,source:"plan",snapshot:s}));
        account.visits = [1,2,4,5,7,9,11,12,14,16,18,20].map(n => ({date:now-n*day,branch:branches[n%2]}));
        localStorage.setItem(key,JSON.stringify(account));
      }
      return HttpResponse.json(account);
    }),
    http.post("/api/portfolio/membership", async ({request}) => {
      const body = await request.json() as {target:string} | {revision:number;command:MembershipCommand};
      try {
        return HttpResponse.json("target" in body ? await localMembership.issue(id,body.target)
          : await localMembership.execute(id,body.revision,body.command));
      } catch (error) {
        return HttpResponse.text(error instanceof Error ? error.message : "Unavailable",{status:409});
      }
    }),
    http.get("/api/portfolio/coaching", () => HttpResponse.json(coaching)),
    http.post("/api/portfolio/coaching", async ({request}) => {
      const cmd = await request.json() as Command;
      const plan = coaching.plans.find(p => p.id === cmd.id);
      const trainer = trainers.find(t => t.id === cmd.id);
      if (cmd.action === "purchasePT" && trainer) {
        const existing = coaching.assignments.find(a => a.trainer === trainer.id);
        if (existing) existing.expires = Math.max(existing.expires, Date.now()) + 90*day;
        else coaching.assignments.push({id:crypto.randomUUID(), trainer:trainer.id, trainerName:trainer.name,
          member:id, memberName:preferences.profile.name, expires:Date.now()+90*day});
      } else if (plan && plan.version === cmd.version) {
        if (cmd.text) plan.messages.push({author:preferences.profile.name,text:cmd.text,time:Date.now()});
        if (cmd.action === "accept") {
          plan.approved = plan.proposal;
          delete plan.proposal;
          plan.decision = "accepted";
        }
        if (cmd.action === "reject") plan.decision = "rejected";
        if (cmd.action === "changes") plan.decision = "changes";
        if (cmd.action === "share") plan.actuals = cmd.actuals;
        else plan.version++;
      } else return new HttpResponse(null,{status:409});
      localStorage.setItem(coachingKey,JSON.stringify(coaching));
      return HttpResponse.json(coaching);
    }),
  ];
}
