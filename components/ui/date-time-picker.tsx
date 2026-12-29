"use client";

import { useState, type ComponentProps } from "react";
import { useParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, ja, vi } from "date-fns/locale";
import { CalendarDays, Clock3 } from "lucide-react";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

const trigger = "h-8 w-full min-w-0 justify-between rounded-lg border-input px-2.5 text-base font-normal transition-colors active:translate-y-0 md:text-sm dark:bg-input/30";
const popup = "data-open:animate-none data-closed:animate-none";

type DateProps = Pick<ComponentProps<"button">, "id" | "disabled" | "aria-label" | "aria-describedby" | "aria-invalid" | "ref" | "onBlur"> & {
  placeholder?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  onValueChange?: (date: string) => void;
};

export function DatePicker({ name, value, defaultValue = "", min, max, required, onValueChange, placeholder, ...props }: DateProps) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(defaultValue);
  const { locale } = useParams();
  const language = locale === "vi" ? vi : locale === "ja" ? ja : enUS;
  const current = value ?? local;
  const selected = current ? parseISO(current) : undefined;
  const start = min ? parseISO(min) : undefined;
  const end = max ? parseISO(max) : undefined;

  return (
    <>
      {name && <input type="hidden" name={name} value={current} disabled={props.disabled} />}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger {...props} type="button" render={<Button variant="outline" className={trigger} />}>
          {selected ? format(selected, "P", { locale: language }) : placeholder ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : "—"}
          <CalendarDays className="size-4 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className={`w-auto p-0 ${popup}`}>
          <Calendar
            mode="single"
            locale={language}
            selected={selected}
            defaultMonth={selected}
            startMonth={start}
            endMonth={end}
            disabled={[...(start ? [{ before: start }] : []), ...(end ? [{ after: end }] : [])]}
            autoFocus
            onSelect={(date) => {
              if (!date && required) return setOpen(false);
              const next = date ? format(date, "yyyy-MM-dd") : "";
              setLocal(next);
              onValueChange?.(next);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  );
}

type TimeProps = { name: string; defaultValue: string; max: string; disabled?: boolean };

export function TimePicker({ name, defaultValue, max, disabled }: TimeProps) {
  const [time, setTime] = useState(defaultValue);
  const [hour, minute] = time.split(":");
  const [lastHour, lastMinute] = max.split(":").map(Number);
  const { locale } = useParams();
  const labels = locale === "vi" ? ["Giờ", "Phút"] : locale === "ja" ? ["時", "分"] : ["Hour", "Minute"];

  return (
    <>
      <input type="hidden" name={name} value={time} disabled={disabled} />
      <Popover>
        <PopoverTrigger type="button" disabled={disabled} render={<Button variant="outline" className={trigger} />}>
          {time}
          <Clock3 className="size-4 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className={`w-auto flex-row items-center ${popup}`}>
          {[hour, minute].map((part, index) => (
            <div key={index} className="grid gap-1">
              <span className="text-xs text-muted-foreground">{labels[index]}</span>
              <Select value={part} onValueChange={(v) => {
                if (v === null) return;
                const next = index === 0 ? v + ":" + minute : hour + ":" + v;
                setTime(next > max ? max : next);
              }}>
                <SelectTrigger aria-label={labels[index]} className="w-20"><SelectValue /></SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className={`max-h-60 min-w-20 ${popup}`}>
                  {Array.from({ length: 1 + (index === 0 ? lastHour : Number(hour) === lastHour ? lastMinute : 59) }, (_, i) => {
                    const option = String(i).padStart(2, "0");
                    return <SelectItem key={option} value={option}>{option}</SelectItem>;
                  })}
                </SelectContent>
              </Select>
            </div>
          ))}
        </PopoverContent>
      </Popover>
    </>
  );
}
