import { LoaderCircle } from "lucide-react";
import { useParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";

export function MapLoading() {
  const { locale } = useParams<{ locale: string }>();
  return (
    <div role="status" className="absolute inset-0 z-10 grid place-items-center bg-muted">
      <span className="flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-sm">
        <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        {locale === "vi" ? "Đang tải bản đồ…" : locale === "ja" ? "地図を読み込み中…" : "Loading map…"}
      </span>
    </div>
  );
}

export function BranchMapSkeleton() {
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[42%_1fr] md:grid-cols-[1fr_380px] md:grid-rows-1">
      <div className="relative"><MapLoading /></div>
      <div className="space-y-4 overflow-hidden p-4">
        <Skeleton className="h-10" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
  );
}
