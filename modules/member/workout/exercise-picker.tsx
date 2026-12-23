"use client";

import { useState } from "react";
import {
  Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList,
} from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";

type Props = {
  id?: string;
  name?: string;
  required?: boolean;
  moves: string[];
  saved?: string[];
  value?: string;
  onChange?: (text: string) => void;
};

export function ExercisePicker({ id, name, required, moves, saved, value, onChange }: Props) {
  // Submit the typed text, not just the last selected suggestion.
  const [local, setLocal] = useState("");
  const text = value ?? local;
  return (
    <>
      {name && <Input type="hidden" name={name} value={text} />}
      <Combobox items={moves} inputValue={text} onInputValueChange={(next) => {
        setLocal(next);
        onChange?.(next);
      }}>
        <ComboboxInput id={id} required={required} placeholder="Squat" className="w-full" />
        <ComboboxContent>
          <ComboboxList>
            {(move: string) => (
              <ComboboxItem key={move} value={move}>
                {saved?.includes(move) && <span aria-hidden>★</span>}
                {move}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </>
  );
}
