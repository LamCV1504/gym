import { Skeleton } from "@/components/ui/skeleton";

const panel = "min-w-0 overflow-hidden rounded-2xl border bg-card";
const lower = panel + " h-[650px] space-y-4 px-5 py-5 sm:px-6";

function Lines() {
  return (
    <div className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-2/5" />
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div aria-busy="true" className={panel + " relative flex flex-col min-h-[30dvh] justify-between gap-2 px-5 py-3"}>
      <Skeleton className="absolute inset-y-0 right-0 w-2/5 rounded-none rounded-tl-full" />
      <div className="w-2/5 space-y-3"><Skeleton className="h-3 w-full" /><Skeleton className="h-12 w-full" /></div>
      <div className="grid w-1/2 grid-cols-5 justify-items-center">
        {[0, 1, 2, 3, 4].map(index => <Skeleton key={index} className="h-16 w-2" />)}
      </div>
      <div className="w-3/5"><Lines /></div>
    </div>
  );
}

export function ActivitySkeleton() {
  return (
    <div aria-busy="true" className={panel + " flex flex-col min-h-[30dvh] justify-center gap-2 px-5 py-2"}>
      <Skeleton className="h-5 w-1/2" />
      <div className="flex gap-3"><Lines /><Lines /><Lines /></div>
      <div className="mt-1 grid grid-cols-12 gap-[3px] pl-5">
        {Array.from({ length: 84 }, (_, i) => <Skeleton key={i} className="h-[clamp(0.5rem,1.3dvh,1rem)] rounded-[3px]" />)}
      </div>
      <Skeleton className="ml-auto h-3 w-28" />
    </div>
  );
}

function Rows({ count, workout = false }: { count: number; workout?: boolean }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="flex items-center gap-3 rounded-xl border p-3">
      <Skeleton className={workout ? "size-14 rounded-xl" : "h-4 w-10"} />
      <Lines />
      <Skeleton className="h-5 w-12 rounded-full" />
    </div>
  ));
}

export function WorkoutSkeleton() {
  return (
    <div aria-busy="true" className={lower}>
      <div className="flex items-center"><Lines /><Skeleton className="h-7 w-20" /></div>
      <Skeleton className="h-5 w-3/4" />
      <div className="grid grid-cols-3 gap-2">
        {[0,1,2].map(i => <div key={i} className="rounded-xl border p-3">
          <Lines /><Skeleton className="mt-3 h-1" />
        </div>)}
      </div>
      <div className="border-t pt-4"><Lines /><Skeleton className="mt-3 h-2" /></div>
      <Rows count={4} workout />
    </div>
  );
}

export function BranchSkeleton() {
  return (
    <div aria-busy="true" className={panel + " h-[410px] xl:h-full space-y-3 px-5 py-3"}>
      <Lines />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-3 w-4/5" />
      <div className="border-t pt-4"><Skeleton className="h-5 w-1/2" /></div>
      <Rows count={3} />
      <div className="flex gap-2"><Lines /><Lines /></div>
    </div>
  );
}
