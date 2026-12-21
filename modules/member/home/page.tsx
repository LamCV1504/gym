"use client";

import dynamic from "next/dynamic";
import { WellnessCards } from "./components/WellnessCards";
import {
  HeroSkeleton,
  ActivitySkeleton,
  WorkoutSkeleton,
  BranchSkeleton,
} from "./components/HomeSkeletons";

const Hero = dynamic(() => import("./components/HeroCard"), {
  loading: HeroSkeleton,
});
const AnalysisSection = dynamic(
  () => import("./components/StatsSection").then((m) => m.AnalysisSection),
  { loading: ActivitySkeleton },
);
const WorkoutSchedule = dynamic(
  () => import("../workout/dashboard").then((m) => m.Today),
  { loading: WorkoutSkeleton },
);
const CurrentBranch = dynamic(() => import("./CurrentBranch"), {
  loading: BranchSkeleton,
});

export function MemberHome({ loading = false }: { loading?: boolean }) {
  return (
    <div
      data-member-home
      className="mx-auto w-full max-w-7xl space-y-4 pb-8 pr-12 sm:pr-14"
    >
      <div className="grid min-w-0 items-stretch gap-4 [&>section]:min-h-[30dvh] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {loading ? <HeroSkeleton /> : <Hero />}
        {loading ? <ActivitySkeleton /> : <AnalysisSection />}
      </div>

      <section
        aria-label="Today's training"
        className="grid gap-4 xl:h-[650px] xl:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      >
        <div className="min-w-0 xl:col-start-2">
          {loading ? (
            <div
              aria-busy="true"
              className="grid h-56 animate-pulse grid-cols-2 gap-3"
            >
              <div className="rounded-2xl bg-muted" />
              <div className="rounded-2xl bg-muted" />
            </div>
          ) : (
            <WellnessCards />
          )}
        </div>
        <div className="min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          {loading ? <WorkoutSkeleton /> : <WorkoutSchedule />}
        </div>
        {loading ? <BranchSkeleton /> : <CurrentBranch />}
      </section>
    </div>
  );
}
