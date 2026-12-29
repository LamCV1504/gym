import { createWorker, OEM, PSM, type Worker } from "tesseract.js";
import { metric, readText, validValue, type Reading } from "./inbody-values";

type Bar = {left:number; right:number; top:number; bottom:number};

// InBody charts print the actual measurement after a solid bar, below the axis labels.
function chartBars(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0,0,width,height);
  const bars: Bar[] = [];
  for (let y=0; y<height; y++) {
    let left=Math.round(width*.12), gap=0;
    for (let x=left; x<width*.75; x++) {
      const i=(y*width+x)*4;
      gap=data[i]+data[i+1]+data[i+2]<475 ? 0 : gap+1;
      if (gap<=width*.0025) continue;
      const right=x-gap;
      if (right-left>width*.07 && left<width*.38) {
        const prev=bars.at(-1);
        if (prev && prev.bottom===y-1 && Math.abs(prev.left-left)<width*.01) {
          prev.bottom=y;
          prev.right=Math.max(prev.right,right);
        } else bars.push({left,right,top:y,bottom:y});
        break;
      }
      left=x+1;
      gap=0;
    }
  }
  return bars.filter(b=>b.bottom-b.top>width*.004 && b.bottom-b.top<width*.018).slice(0,12);
}

async function readCharts(worker: Worker, canvas: HTMLCanvasElement, signal: AbortSignal) {
  const values: Reading = {};
  const crop = document.createElement("canvas");
  async function line(x:number,y:number,w:number,h:number) {
    signal.throwIfAborted();
    crop.height=80;
    crop.width=Math.round(w/h*crop.height);
    crop.getContext("2d")!.drawImage(canvas,Math.round(x),Math.round(y),Math.round(w),Math.round(h),0,0,crop.width,crop.height);
    return (await worker.recognize(crop)).data;
  }
  await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});
  for (const bar of chartBars(canvas)) {
    const h=bar.bottom-bar.top+1;
    const label=await line(Math.max(0,bar.left-h*15),bar.top-2.25*h,Math.min(bar.left,h*15)-h,3.55*h);
    const key=metric(label.text);
    if (!key || values[key]!==undefined || label.confidence<40) continue;
    const number=await line(bar.right+h*.2,bar.top-h*.75,h*6.7,h*2.55);
    const text=number.text.trim().replace(",",".");
    if (number.confidence>=60 && /^\d{1,3}\.\d{1,2}$/.test(text) && validValue(key,Number(text))) values[key]=Number(text);
    if (values.weight && values.muscle && values.fat) break;
  }
  return values;
}

export async function scanInBody(file:File, signal:AbortSignal): Promise<Reading> {
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,2600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(bitmap.width*scale);
  canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="white";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  signal.throwIfAborted();
  const worker=await createWorker("eng+vie",OEM.LSTM_ONLY,{
    workerPath:"/ocr/worker.min.js",corePath:"/ocr",langPath:"/ocr",
    workerBlobURL:false, errorHandler:()=>{},
  });
  const stop=()=>{void worker.terminate()};
  signal.addEventListener("abort",stop,{once:true});
  try {
    signal.throwIfAborted();
    const charts=await readCharts(worker,canvas,signal);
    await worker.setParameters({tessedit_pageseg_mode:PSM.AUTO});
    // Smaller pass for dates and plain-text reports, without mistaking graph scales for values.
    const small=document.createElement("canvas");
    const factor=Math.min(1,1600/Math.max(canvas.width,canvas.height));
    small.width=Math.round(canvas.width*factor);
    small.height=Math.round(canvas.height*factor);
    small.getContext("2d")!.drawImage(canvas,0,0,small.width,small.height);
    const {data}=await worker.recognize(small);
    return {...readText(data.text), ...charts};
  } finally {
    signal.removeEventListener("abort",stop);
    if(!signal.aborted) stop();
  }
}
