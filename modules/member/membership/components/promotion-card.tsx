"use client";

import { Button } from "@/components/ui/button";

type Promo = {
  title: string;
  description: string;
  discount: string;
  expiresIn: string;
};

export function PersonalPromotionCard({ promo }: { promo: Promo }) {
  return (
    <div className="rounded-2xl border border-warning/30 bg-warning/10 p-5 space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-warning">🔥 {promo.title}</h3>
        <span className="text-sm text-warning">{promo.expiresIn}</span>
      </div>

      <p className="text-sm text-muted-foreground">{promo.description}</p>

      <div className="flex justify-between items-center">
        <span className="text-lg font-bold text-warning">
          {promo.discount}
        </span>
        <Button>Use now</Button>
      </div>
    </div>
  );
}
