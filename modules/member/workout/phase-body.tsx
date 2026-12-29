"use client";

import { useClasses } from "../classes/hooks/use-classes";
import type { Body } from "./model";

type Report = { key: string; date: string; body?: Body };

export function InBodyComparison({ reports }: { reports: Report[] }) {
  const { tr, locale } = useClasses();
  const first = reports[0];
  const last = reports[reports.length - 1];
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const signed = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, signDisplay: "exceptZero" });
  const metrics = [
    ["weight", tr("Cân nặng","Weight","体重"), "kg"],
    ["fat", tr("Mỡ cơ thể","Body fat","体脂肪"), "%"],
    ["muscle", tr("Khối lượng cơ","Muscle mass","筋肉量"), "kg"],
    ["waist", tr("Vòng eo","Waist","腹囲"), "cm"],
  ] as const;
  const display = (value?: number) => value == null ? "—" : number.format(value);

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {tr("Từ","From","開始")} <time className="font-semibold">{first.date}</time>
      <span aria-hidden>→</span>
      {tr("Đến","To","終了")} <time className="font-semibold">{last.date}</time>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(([key,label,unit])=>{
        const a=first.body?.[key], b=last.body?.[key];
        const deltaUnit=key==="fat" ? tr("điểm %","pp","ポイント") : unit;
        return <div key={key} className="space-y-1 rounded-xl border bg-muted/40 p-3">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="font-semibold tabular-nums">{display(a)} → {display(b)} {unit}</p>
          <p className="text-sm tabular-nums text-primary-text">
            {a==null || b==null ? "—" : signed.format(b-a)+" "+deltaUnit}
          </p>
        </div>;
      })}
    </div>
    {reports.some(p=>!p.body) && <p className="text-sm text-muted-foreground">
      {tr("Phiếu chưa xác nhận hiển thị dấu —. Chọn Đọc số đo trên ảnh rồi lưu để bổ sung.",
        "Unconfirmed reports show —. Choose Scan readings on the photo and save to add measurements.",
        "未確認の測定値は — で表示されます。写真の「読み取る」から保存してください。")}
    </p>}
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
        <thead className="bg-muted/60">
          <tr>
            <th className="p-3 text-left">{tr("Ngày đo","Measurement date","測定日")}</th>
            {metrics.map(([key,label,unit])=><th key={key} className="p-3">{label} ({unit})</th>)}
          </tr>
        </thead>
        <tbody>
          {reports.map((report,index)=><tr className="border-t" key={report.key}>
            <th className="p-3 text-left font-medium">#{index+1} · {report.date}</th>
            {metrics.map(([key])=><td className="p-3" key={key}>{display(report.body?.[key])}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  </section>;
}
