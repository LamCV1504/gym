import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useClasses } from "../../classes/hooks/use-classes";
import { useProfileStore } from "../hooks/useProfile";

export function PersonalInfo() {
  const {tr} = useClasses();
  const p = useProfileStore(s=>s.profile);
  if (!p) return null;
  const goals = {
    lose_weight: tr("Giảm cân","Lose weight","減量"),
    gain_muscle: tr("Tăng cơ","Gain muscle","筋力アップ"),
    maintain: tr("Duy trì","Maintain","維持"),
  };
  const gender = p.gender === "male" ? tr("Nam","Male","男性") : p.gender === "female"
    ? tr("Nữ","Female","女性") : p.gender ? tr("Khác","Other","その他") : undefined;
  const groups = [
    [tr("Thông tin cá nhân","Personal information","個人情報"), [
      [tr("Năm sinh","Birth year","生年"),p.yearOfBirth],
      [tr("Giới tính","Gender","性別"),gender],
      [tr("Mục tiêu","Goal","目標"),p.goal && goals[p.goal]],
      [tr("Cân nặng mục tiêu","Target weight","目標体重"),p.targetWeight,"kg"],
    ]],
    [tr("Chỉ số cơ thể","Body metrics","身体データ"), [
      [tr("Chiều cao","Height","身長"),p.height,"cm"],
      [tr("Cân nặng","Weight","体重"),p.weight,"kg"],
      [tr("Mỡ cơ thể","Body fat","体脂肪"),p.bodyFat,"%"],
      ["BMI",p.height && p.weight ? (p.weight / (p.height / 100) ** 2).toFixed(1) : undefined],
    ]],
    [tr("Số đo","Measurements","サイズ"), [
      [tr("Ngực","Chest","胸囲"),p.chest,"cm"],
      [tr("Eo","Waist","腹囲"),p.waist,"cm"],
      [tr("Hông","Hip","ヒップ"),p.hip,"cm"],
      [tr("Tay","Arm","腕"),p.arm,"cm"],
      [tr("Đùi","Thigh","太もも"),p.thigh,"cm"],
    ]],
  ] as const;
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    {groups.map(([title,rows])=><Card key={title} className="gap-2">
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent><dl className="divide-y text-sm">
        {rows.map(([label,value,unit])=><div key={label} className="flex items-center justify-between gap-2 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right font-medium tabular-nums">{value == null ? "—" : [value,unit].filter(v=>v!=null).join(" ")}</dd>
        </div>)}
      </dl></CardContent>
    </Card>)}
  </div>;
}
