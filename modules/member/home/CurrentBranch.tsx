"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Compass, Maximize2, Minimize2, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useClasses } from "../classes/hooks/use-classes";
import BranchCard from "./BranchCard";
import { BranchMapSkeleton } from "./MapLoading";

const BranchMap = dynamic(() => import("./BranchMap"), {
  ssr: false,
  loading: BranchMapSkeleton,
});

export default function CurrentBranch() {
  const { tr } = useClasses();
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  return <>
    <BranchCard action={
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline">
        <Compass size={15} />{tr("Khám phá", "Explore", "探す")}
      </button>
    } />
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={`flex flex-col overflow-hidden! bg-background ${full ? "inset-0" : "inset-0 m-auto h-[92dvh] w-[96vw] max-w-6xl rounded-2xl"}`}>
        <header className="flex items-center gap-3 border-b px-4 py-3">
          <DialogTitle className="mr-auto font-semibold">{tr("Khám phá chi nhánh", "Explore branches", "店舗を探す")}</DialogTitle>
          <button aria-label={tr("Toàn màn hình","Fullscreen","全画面")} aria-pressed={full} onClick={() => setFull(!full)}>{full ? <Minimize2 /> : <Maximize2 />}</button>
          <button aria-label={tr("Đóng","Close","閉じる")} onClick={() => setOpen(false)}><X /></button>
        </header>
        {open && <BranchMap />}
      </DialogContent>
    </Dialog>
  </>;
}
