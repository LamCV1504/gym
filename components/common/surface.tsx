import { cn } from "@/lib/utils";

type Variant = "default" | "soft" | "strong";

export function Surface({
  children,
  active,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  active?: boolean;
  variant?: Variant;
  className?: string;
}) {
  const variants = {
    default: "bg-card text-card-foreground",
    soft: "bg-secondary text-secondary-foreground",
    strong: "bg-accent text-accent-foreground",
  };

  return (
    <div
      className={cn(
        "relative rounded-xl backdrop-blur-xl transition-all duration-300",
        variants[variant],
        active && "bg-linear-to-r from-primary/10 via-primary/5 to-transparent",
        "hover:bg-primary/5",
        className,
      )}
    >
      {active && (
        <>
          <div className="absolute inset-0 rounded-xl border-r border-primary/20 pointer-events-none" />
          <div className="absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_left,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_70%)] pointer-events-none" />
        </>
      )}

      {children}
    </div>
  );
}
