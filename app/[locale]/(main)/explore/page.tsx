'use client'

import { ExerciseModal } from "@/modules/member/explore/components/ExerciseModal";
import { ExploreGrid } from "@/modules/member/explore/components/ExploreGrid";
import { FilterMenu, ListSearch, matchesSearch } from "@/components/ui/list-tools";
import { Button } from "@/components/ui/button";
import { useClasses } from "@/modules/member/classes/hooks/use-classes";


import { useQuery } from "@tanstack/react-query";
import { useMember } from "@/stores/demo-member";
import { exercises as library } from "@/modules/member/explore/data/mockData";
import { Exercise } from "@/modules/member/explore/type";
import { useState } from "react";

export default function ExplorePage() {
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [keyword, setKeyword] = useState("");

  const { tr } = useClasses();
  const [muscle, setMuscle] = useState("");
  const [gear,setGear] = useState("");
  const demo = useMember()?.id.startsWith("showcase-");
  const query = useQuery({
    queryKey: ["portfolio","exercises"],
    enabled: !!demo,
    queryFn: async (): Promise<Exercise[]> => {
      const response = await fetch("/api/portfolio/exercises");
      if (!response.ok) throw new Error("Exercise library unavailable");
      return response.json();
    },
  });
  if (demo && query.isPending) return <div role="status">…</div>;
  if (demo && query.isError) return <Button onClick={() => query.refetch()}>{tr("Thử lại","Retry","再試行")}</Button>;
  const exercises = query.data && demo ? query.data : library;
  const equipment = [...new Set(exercises.flatMap(e => e.gear ? [e.gear] : []))];
  const muscles = [...new Set(exercises.flatMap(e => e.muscles))];
  const filtered: Exercise[] = exercises.filter((e) =>
    matchesSearch([e.name,e.vi,e.gear,e.musclesVi,...e.muscles].join(" "),keyword) && (!gear || e.gear === gear) && (!muscle || e.muscles.includes(muscle))
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-2">
        <ListSearch value={keyword} change={setKeyword} label={tr("Tìm bài tập","Search exercises","種目を検索")} />
        <FilterMenu title={tr("Lọc bài tập","Filter exercises","種目を絞り込む")} count={Number(!!muscle)+Number(!!gear)}>
          {[
            {label:tr("Thiết bị","Equipment","器具"), options:equipment, value:gear, change:setGear},
            {label:tr("Nhóm cơ","Muscle group","筋肉の部位"), options:muscles, value:muscle, change:setMuscle},
          ].map(({label,options,value,change}) => <label key={label} className="grid gap-1 text-sm">
            {label}
            <select className="w-full rounded-lg border bg-background p-2" value={value} onChange={e=>change(e.target.value)}>
              <option value="">{tr("Tất cả","All","すべて")}</option>
              {options.map(v=><option key={v}>{v}</option>)}
            </select>
          </label>)}
          <Button variant="outline" onClick={()=>{setGear("");setMuscle("");}}>{tr("Đặt lại","Reset","リセット")}</Button>
        </FilterMenu>
      </div>
      {!filtered.length && <p role="status">{tr("Không tìm thấy bài tập","No exercises found","該当する種目はありません")}</p>}

      <ExploreGrid data={filtered} onSelect={setSelected} />

      <ExerciseModal
        item={selected}
        onClose={() => setSelected(null)}
        onSelect={setSelected}
      />
    </div>
  );
}
