import { Clock3, MapPin, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { access, balance, type Account } from "../../../membership/catalog";
import { timeRange, type Session } from "../../schedule";
import type { Translate } from "../../hooks/use-classes";

export type EventProps = { item: Session; booked: boolean; tr: Translate; onSelect: (item: Session) => void };

export function ClassEventCard({ item, booked, tr, onSelect, account }: EventProps & { account?: Account }) {
  const left = Math.max(0,item.remaining - Number(booked));
  const source = account && access(account, item);
  const pass = account?.passes.find(p => p.id === source);
  return (
    <Card className="gap-0 overflow-hidden py-0 transition-colors hover:border-primary/60">
      <Button variant="custom" className="block w-full text-left focus-visible:ring-inset" onClick={() => onSelect(item)}>
        <span className="block h-24 @min-[64rem]/card:h-16 bg-cover bg-center [mask-image:linear-gradient(black_35%,transparent)]" style={{ backgroundImage: "url(" + item.image + ")" }} />
        <span className="relative -mt-2 flex flex-col gap-1.5 px-2.5 pb-3 text-xs text-muted-foreground [&>span]:flex [&>span]:items-center [&>span]:gap-1 [&_svg]:size-3 [&_svg]:shrink-0">
          <strong className="text-sm leading-tight text-foreground">{item.name}</strong>
          <span><MapPin />{item.branch}</span>
          <span><Clock3 />{timeRange(item)}</span>
          <span><UserRound />{item.trainer}</span>
          {account && !booked && left > 0 && <span className="font-medium text-primary-text">
            {source === "plan" ? tr("Trong thẻ","Included","対象")
              : pass ? balance(account,pass) + tr(" lượt"," credits","回")
              : tr("Cần gói bổ sung","Add-on required","追加が必要")}
          </span>}
          <span className={"mt-1 self-start rounded-full px-2 py-1 font-semibold " + (booked ? "bg-primary/15 text-primary-text" : "bg-muted text-foreground")}>
            {account?.waiting?.[item.id] ? tr("Đang chờ","Waitlisted","空席待ち") : booked ? tr("Đã đặt","Booked","予約済み") : !left ? tr("Hết chỗ","Full","満席") : tr("Còn "+left+" chỗ",left+" left","残り"+left+"席")}
          </span>
        </span>
      </Button>
    </Card>
  );
}
