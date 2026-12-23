"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";

import { Toaster } from "./sonner";
import { Dialog, DialogContent, DialogTitle } from "./dialog";
import { Button } from "./button";

type Question = { message: string; resolve: (answer: boolean) => void };
const Confirmation = createContext<(message: string) => Promise<boolean>>(async () => false);
export const useConfirmation = () => useContext(Confirmation);

export function FormFeedback({ children }: { children: ReactNode }) {
  const { locale } = useParams();
  const [question, setQuestion] = useState<Question | null>(null);
  const ask = useCallback((message: string) => new Promise<boolean>((resolve) => {
    setQuestion({ message, resolve });
  }), []);

  function answer(value: boolean) {
    question?.resolve(value);
    setQuestion(null);
  }

  return (
    <Confirmation.Provider value={ask}>
      {children}
      <Toaster />
      <Dialog open={!!question} onOpenChange={(open) => { if (!open) answer(false); }}>
        <DialogContent className="left-1/2 top-1/2 w-[min(26rem,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-6">
          <DialogTitle className="text-base font-semibold">{question?.message}</DialogTitle>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={() => answer(false)}>
              {locale === "vi" ? "Hủy" : locale === "ja" ? "キャンセル" : "Cancel"}
            </Button>
            <Button onClick={() => answer(true)}>
              {locale === "vi" ? "Xác nhận" : locale === "ja" ? "確認" : "Confirm"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Confirmation.Provider>
  );
}
