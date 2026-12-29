"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { useClasses } from "../classes/hooks/use-classes";
import type { Reading } from "./inbody-values";
import { MeasurementForm, type MeasurementSave } from "./measurement-form";

export function InBodyReview({ file, date, min, max, save, close }: {
  file: File; date: string; min: string; max: string; save: MeasurementSave; close: () => void;
}) {
  const { tr } = useClasses();
  const formId = useId();
  const [url,setUrl] = useState("");
  const [result,setResult] = useState<Reading>();
  const [failed,setFailed] = useState(false);
  const [saveFailed,setSaveFailed] = useState(false);
  useEffect(()=>{
    const src=URL.createObjectURL(file);
    setUrl(src);
    const controller=new AbortController();
    const {signal}=controller;
    const timeout=setTimeout(()=>{
      controller.abort();
      setFailed(true);
    },60000);
    import("./inbody-ocr")
      .then(({scanInBody})=>scanInBody(file,signal))
      .then(reading=>{if(!signal.aborted)setResult(reading)})
      .catch(()=>{if(!signal.aborted)setFailed(true)})
      .finally(()=>clearTimeout(timeout));
    return ()=>{
      clearTimeout(timeout);
      controller.abort();
      URL.revokeObjectURL(src);
    };
  },[file]);
  const detected=result?.date;
  const inRange=detected && detected>=min && detected<=max;
  const found=result && (result.weight || result.fat || result.muscle || result.waist);
  return <Dialog open onOpenChange={open=>{if(!open)close()}}>
    <DialogContent className="inset-0 m-auto flex h-fit max-h-[92dvh] w-[94vw] max-w-5xl flex-col overflow-hidden rounded-2xl">
      <div className="shrink-0 border-b px-5 py-4 text-lg">
        <DialogHeader title={tr("Kiểm tra số đo InBody","Review InBody readings","InBody測定値の確認")}
          closeLabel={tr("Đóng","Close","閉じる")} onClose={close}/>
      </div>
      <div className="grid min-h-0 gap-5 overflow-y-auto p-5 md:grid-cols-2">
        {url && <a className="relative block h-56 cursor-zoom-in overflow-hidden rounded-xl bg-muted md:h-auto md:min-h-96" href={url} target="_blank" rel="noreferrer">
          <Image unoptimized fill src={url} alt={file.name} className="object-contain" />
        </a>}
        <div className="min-w-0 space-y-4 self-center">
          {!failed && !result ? <p role="status" className="flex items-center gap-2">
            <LoaderCircle className="animate-spin"/>
            {tr("Đang đọc ảnh trên thiết bị…","Reading on this device…","端末で読み取り中…")}
          </p> : <>
            <p role="status" className="text-sm">{found
              ? tr("Đối chiếu với ảnh, sửa số liệu và bổ sung ô còn thiếu trước khi lưu.",
                "Check the photo, correct the readings and fill any gaps before saving.",
                "保存前に写真と照合し、不足している値を入力してください。")
              : tr("Không đọc được số đo. Bạn có thể nhập tay từ ảnh.",
                "Could not read the measurements. Enter them from the photo.",
                "読み取れませんでした。写真を見ながら手入力してください。")}</p>
            {!inRange && <p className="text-sm font-medium text-primary-text">
              {detected ? tr(`Ngày trên phiếu (${detected}) không hợp lệ.`,
                `Report date (${detected}) is outside the allowed date range.`,`測定日（${detected}）は無効です。`)
                : tr("Không đọc được ngày đo.","No measurement date detected.","測定日を読み取れません。")}
              {" "}{tr("Vui lòng kiểm tra ngày chụp đang dùng.","Check the selected photo date.","撮影日を確認してください。")}
            </p>}
            <MeasurementForm reviewFormId={formId} min={min} max={max} values={result ?? {}} date={inRange?detected:date}
              save={async (time,body)=>{
                const saved=await save(time,body);
                if(!saved)setSaveFailed(true);
                return saved;
              }} onSaved={close}/>
            {saveFailed && <p role="alert">{tr("Chưa lưu số đo.","Measurements not saved.","未保存です。")}</p>}
          </>}
        </div>
      </div>
      <footer className="flex shrink-0 justify-end gap-3 border-t px-5 py-4">
        <Button type="button" variant="outline" size="lg" className="min-w-24 max-sm:flex-1" onClick={close}>
          {tr("Hủy","Cancel","キャンセル")}
        </Button>
        <Button type="submit" form={formId} size="lg" className="min-w-24 max-sm:flex-1" disabled={!failed && !result}>
          {tr("Lưu","Save","保存")}
        </Button>
      </footer>
    </DialogContent>
  </Dialog>;
}
