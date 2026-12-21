import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Exercise } from "../type";
import { SuggestedList } from "./SuggestedList";
import {useJournal} from "../../workout/use-journal";
import { Button } from "@/components/ui/button";

export function ExerciseModal({ item, onClose, onSelect }: { item: Exercise | null; onClose: () => void; onSelect: (item: Exercise) => void }) {
  const {data,save,tr,failed}=useJournal();
  const saved=data?.saved??[];
  if (!item) return null;

  const getAspect = () => {
  switch (item.layout) {
    case "vertical":
      return "aspect-[9/16]";
    case "horizontal":
      return "aspect-video"; // 16:9
    default:
      return "aspect-square";
  }
};

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="inset-0 m-auto bg-popover text-popover-foreground w-[90%] h-[80%] rounded-2xl flex overflow-hidden">
        {/* LEFT */}
        <div className="flex-1 p-4 overflow-y-auto">
<div
  className={`
    ${getAspect()}
    mx-auto
    ${item.layout === "vertical" ? "w-[300px]" : "w-full max-w-[800px]"}
  `}
>
  <iframe
    src={`https://www.youtube.com/embed/${item.youtubeId}`}
    className="w-full h-full rounded-xl"
    allowFullScreen
  />
</div>

          <DialogTitle className="text-xl font-bold mt-3">{item.name}</DialogTitle>
          {data&&<Button variant="outline" aria-pressed={saved.includes(item.name)} onClick={()=>save({...data,saved:saved.includes(item.name)?saved.filter(n=>n!==item.name):[...saved,item.name]})}>{saved.includes(item.name)?tr("Bỏ lưu","Unsave","解除"):tr("Lưu bài tập","Save exercise","保存")}</Button>}
          {failed&&<p role="alert">{tr("Không lưu được","Save failed","保存失敗")}</p>}
          <p className="text-muted-foreground">{item.description}</p>
          <p className="text-sm mt-2">
            Muscles: {item.muscles.join(", ")}
          </p>
        </div>

        {/* RIGHT */}
        <div className="w-[300px] border-l p-4 overflow-y-auto">
          <SuggestedList current={item} onSelect={onSelect} />
        </div>

        <Button
        onClick={onClose}
        variant="secondary"
      
        className="absolute top-2 right-2 px-3 py-1 rounded"
      >
        X
      </Button>
      </DialogContent>
    </Dialog>
  );
}
