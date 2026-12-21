import { Input } from "@/components/ui/input";
export function SearchBar({ onSearch }: { onSearch: (v: string) => void }) {
  return (
    <Input
      placeholder="Search exercises..."
      onChange={(e) => onSearch(e.target.value)}
      className="h-auto w-full p-3 mb-4 rounded-xl border"
    />
  );
}
