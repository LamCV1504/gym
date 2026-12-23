"use client";

import {
  FieldValues,
  Path,
  useFormContext,
  ControllerRenderProps,
} from "react-hook-form";

import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { DatePicker } from "@/components/ui/date-time-picker";
import { format, parseISO } from "date-fns";

type Props<T extends FieldValues> = {
  name: Path<T>;
  label?: string;
  mode?: "single" | "multiple" | "range" | undefined;
};

export function FormDatePicker<T extends FieldValues>({
  name,
  label,

}: Props<T>) {
  const { control } = useFormContext<T>();

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }: { field: ControllerRenderProps<T, Path<T>> }) => (
        <FormItem>
          {label && <FormLabel>{label}</FormLabel>}

          <FormControl>
            <DatePicker
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value ? format(field.value, "yyyy-MM-dd") : ""}
              onValueChange={(value) => field.onChange(value ? parseISO(value) : undefined)}
            />
          </FormControl>

          <FormMessage />
        </FormItem>
      )}
    />
  );
}

