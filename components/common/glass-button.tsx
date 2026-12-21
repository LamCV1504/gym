import { Button } from "@/components/ui/button";

export function ActionButton({
  icon,
  badge,
}: {
  icon: React.ReactNode;
  badge?: boolean;
}) {
  return (
    <Button variant="custom"
      className="relative w-10 h-10 flex items-center justify-center 
      rounded-2xl overflow-hidden
      bg-card text-card-foreground backdrop-blur-2xl
      border border-border
      hover:text-foreground
      transition-all duration-300
      hover:scale-105 active:scale-95"
    >
      {/* Glass reflection */}
      <div
        className="absolute inset-0 rounded-2xl 
        bg-linear-to-br from-foreground/10 via-transparent to-transparent
        opacity-40 pointer-events-none"
      />

      {/* Inner glow */}
      <div
        className="absolute inset-0 rounded-2xl 
        pointer-events-none shadow-[inset_0_1px_2px_var(--border)]"
      />

      {/* Icon */}
      <div className="relative z-10">{icon}</div>

      {/* Badge */}
      {badge && (
        <span
          className="absolute top-1 right-1 w-2 h-2 
          bg-destructive rounded-full shadow-sm shadow-destructive/60"
        />
      )}
    </Button>
  );
}
