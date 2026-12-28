import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import type { Exercise } from "../type";
import { SuggestedList } from "./SuggestedList";
import {useJournal} from "../../workout/use-journal";
import { Button, buttonVariants } from "@/components/ui/button";
import { ExternalLink, Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { getThumbnail } from "@/lib/utils";

function ExerciseVideo({ item, label }: { item: Exercise; label: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative mx-auto aspect-video w-full max-w-[800px] overflow-hidden rounded-xl bg-muted">
      {playing ? (
        <iframe title={item.name} className="size-full"
          src={`https://www.youtube.com/embed/${item.youtubeId}?autoplay=1&playsinline=1`}
          allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={label + ": " + item.name}
          className="group absolute inset-0 grid cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
          <Image src={getThumbnail(item.youtubeId)} alt="" fill unoptimized className="object-cover" />
          <span className="relative flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg motion-safe:transition-transform group-hover:scale-105">
            <Play size={18} fill="currentColor" />{label}
          </span>
        </button>
      )}
    </div>
  );
}

export function ExerciseModal({ item, onClose, onSelect }: { item: Exercise | null; onClose: () => void; onSelect: (item: Exercise) => void }) {
  const {data,save,tr,failed}=useJournal();
  const saved=data?.saved??[];
  if (!item) return null;

  const youtube = item.youtubeId ? "https://www.youtube.com/watch?v=" + item.youtubeId
    : "https://www.youtube.com/results?search_query=" + encodeURIComponent(item.name + " exercise technique");

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="inset-0 m-auto flex h-fit max-h-[90dvh] w-[min(72rem,94vw)] flex-col gap-4 overflow-hidden rounded-2xl border p-4 sm:p-5">
        <DialogHeader title={item.name} closeLabel={tr("Đóng","Close","閉じる")} onClose={onClose} />
        <div key={item.id} className="min-h-0 overflow-y-auto overscroll-contain">
          <div className="grid items-start gap-5 lg:has-[aside]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-3">
              {item.youtubeId && <ExerciseVideo item={item} label={tr("Xem video","Play video","動画を再生")} />}
              {item.vi && <p className="text-sm text-muted-foreground">{item.vi} · {item.gear}</p>}
              <a className={buttonVariants({variant:"secondary",className:"mr-2 rounded-full"})} href={youtube} target="_blank" rel="noopener noreferrer">
                <ExternalLink />{item.youtubeId ? tr("Xem trên YouTube","Watch on YouTube","YouTubeで見る") : tr("Tìm trên YouTube","Search YouTube","YouTubeで検索")}
              </a>
              {data&&<Button variant="outline" aria-pressed={saved.includes(item.name)} onClick={()=>save({...data,saved:saved.includes(item.name)?saved.filter(n=>n!==item.name):[...saved,item.name]})}>{saved.includes(item.name)?tr("Bỏ lưu","Unsave","解除"):tr("Lưu bài tập","Save exercise","保存")}</Button>}
              {failed&&<p role="alert">{tr("Không lưu được","Save failed","保存失敗")}</p>}
              <div className="space-y-3 text-sm">
                <p><strong>{tr("Cơ tác động","Muscles","対象筋")}:</strong> {tr(item.musclesVi ?? item.muscles.join(", "),item.muscles.join(", "),item.muscles.join(", "))}</p>
                <p>{tr(item.stepsVi ?? item.description,item.description,item.description)}</p>
                {item.cue && <p className="rounded-xl bg-muted p-3"><strong>{tr("Lưu ý","Form cues","注意点")}:</strong> {tr(item.cueVi ?? item.cue,item.cue,item.cue)}</p>}
              </div>
            </div>
            <SuggestedList current={item} onSelect={onSelect} title={tr("Bài tập gợi ý","Suggested exercises","おすすめの種目")} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
