"use client";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Staff } from "./portfolio";
import type { PreviewData } from "./data";
import { branchMenu } from "./operations";

export function BranchDemo({
  manager,
  data,
}: {
  manager: boolean;
  data: PreviewData;
}) {
  const key = useSearchParams().get("branch") ?? (manager ? "" : "visits");
  const item = branchMenu(manager).find(
    (x) => x.href === "/home?branch=" + key,
  );
  const query = useQuery({
    queryKey: ["portfolio", manager, key],
    enabled: !!item,
    queryFn: async () => {
      const res = await fetch("/api/portfolio/branch/" + key);
      if (!res.ok) throw Error("Unavailable");
      return res.json() as Promise<string[]>;
    },
  });
  if (!item) return manager ? <Staff manager data={data} /> : null;
  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <p className="text-muted-foreground">
        {data.branch} · {data.name}
      </p>
      <h1 className="text-3xl font-bold">{item.label}</h1>
      <Card className="gap-0 divide-y px-5">
        {query.isError ? (
          <p role="alert">Unavailable</p>
        ) : (
          (query.data?.map((line) => (
            <p key={line} className="py-5">
              {line}
            </p>
          )) ?? (
            <p role="status" className="py-5">
              Loading…
            </p>
          ))
        )}
      </Card>
    </section>
  );
}
