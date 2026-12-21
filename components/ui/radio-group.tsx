"use client";

import { Radio } from "@base-ui/react/radio";
export { RadioGroup } from "@base-ui/react/radio-group";

export function RadioGroupItem(props: Radio.Root.Props) {
  return (
    <Radio.Root data-slot="radio-group-item" className="inline-grid size-4 place-items-center rounded-full border border-input focus-visible:ring-2 focus-visible:ring-ring" {...props}>
      <Radio.Indicator className="size-2 rounded-full bg-primary" />
    </Radio.Root>
  );
}
