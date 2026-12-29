import Image from "next/image";
import { GymLogo } from "@/components/layout/logo";
import background from "@/public/log-in-background.jpg";

export function AuthCard({ title, description, children }: {
  title: string; description: string; children: React.ReactNode;
}) {
  return (
    <main className="relative isolate grid min-h-svh place-items-center bg-background page-main pt-4 text-foreground">
      <Image src={background} alt="" fill preload sizes="100vw" className="pointer-events-none -z-20 object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-background/55 dark:bg-background/85" />
      <section className="w-full max-w-md rounded-3xl border border-foreground/10 bg-background/55 dark:bg-card/95 p-6 shadow-xl backdrop-blur-lg sm:p-9">
        <header className="mb-6 text-center">
          <div className="mb-4 flex items-center justify-center gap-2 font-bold"><GymLogo /></div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-balance text-sm">{description}</p>
        </header>
        {children}
      </section>
    </main>
  );
}
