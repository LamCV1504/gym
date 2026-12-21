import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { branches } from "../../schedule";
import type { Translate } from "../../hooks/use-classes";

export function BranchFilter({ value, change, tr }: { value: string; change: (branch: string) => void; tr: Translate }) {
  const all = tr("Tất cả chi nhánh","All locations","全店舗");
  return (
    <Select value={value} onValueChange={v => change(v ?? "all")}>
      <SelectTrigger aria-label={all}><SelectValue>{value === "all" ? all : value}</SelectValue></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {branches.map(branch => <SelectItem key={branch} value={branch}>{branch}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
