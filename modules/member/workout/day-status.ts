import {CalendarClock,CalendarDays,CircleCheck,CircleDashed,CircleGauge,CircleX,Moon} from "lucide-react";

export const dayStatus={
  completed:[CircleCheck,"text-emerald-700 dark:text-emerald-400"],
  active:[CircleDashed,"text-orange-700 dark:text-orange-400"],
  partial:[CircleGauge,"text-amber-700 dark:text-amber-300"],
  missed:[CircleX,"text-red-700 dark:text-red-400"],
  rest:[Moon,"text-blue-700 dark:text-blue-300"],
  scheduled:[CalendarClock,"text-muted-foreground"],
  free:[CalendarDays,"text-muted-foreground"],
} as const;
