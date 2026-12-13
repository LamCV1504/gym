"use client";

import { WorkoutSchedule } from "./WorkoutShedule";
import CurrentBranch from "./CurrentBranch";
import Hero from "./components/HeroCard";
import { AnalysisSection } from "./components/StatsSection";

export function MemberHome() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-8 pr-12 sm:pr-14">
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Hero />
        <AnalysisSection />
      </div>

      <section aria-label="Today's training" className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <WorkoutSchedule />
        <CurrentBranch />
      </section>
    </div>
  );
}
