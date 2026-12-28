"use client";

import { ListFilter, Search } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "./popover";
import { Input } from "./input";
import { Button } from "./button";

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").trim();
}

export function matchesSearch(value: string, query: string) {
  return normalize(value).includes(normalize(query));
}

export function ListSearch({ value, change, label }: {
  value: string; change: (value: string) => void; label: string;
}) {
  return <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
    <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    <Input type="search" value={value} onChange={e => change(e.target.value)}
      aria-label={label} placeholder={label} className="h-9 w-full pl-9" />
  </div>;
}

export function FilterMenu({ title, count, children }: {
  title: string; count: number; children: React.ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant={count ? "secondary" : "outline"} size="icon" />}
        className="relative"
        aria-label={title}
        title={title}
      >
        <ListFilter aria-hidden />
        {!!count && (
          <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground">
            {count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="flex max-h-[min(75dvh,var(--available-height))] w-[min(20rem,90vw)] flex-col gap-3 overflow-y-auto p-4">
        <strong className="text-sm">{title}</strong>
        {children}
      </PopoverContent>
    </Popover>
  );
}
