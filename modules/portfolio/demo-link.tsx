import { Play } from "lucide-react";

export function DemoLink({locale}: {locale:string}) {
  return <a href={`/${locale}/demo`} className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-primary/50 bg-primary/5 text-sm font-semibold text-primary-text hover:bg-primary/15">
    <Play size={16}/>{locale==="vi"?"Trải nghiệm Demo":locale==="ja"?"デモを試す":"Try demo"}
  </a>;
}
