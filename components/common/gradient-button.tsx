import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


type ButtonVariant = "ghost" | "filled" | "soft";
type Size = "sm" | "md";

export function GradientButton({
  children,
  variant = "ghost",
  size = "md",
  active,
  className,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: Size;
  active?: boolean;
  className?: string;
}) {
  const sizes = {
    sm: "h-8 px-2 text-sm",
    md: "h-9 px-3 text-sm",
  };

  const variants = {
    ghost: "bg-transparent hover:bg-secondary",
    soft: "bg-secondary hover:bg-accent",
    filled: "bg-primary text-primary-foreground hover:bg-primary/90",
  };

  return (
    <Button variant="custom"
      aria-pressed={active}
      className={cn(
        "flex items-center justify-center rounded-xl",
        sizes[size],
        variants[variant],
        "transition-all",
        className,
      )}
    >
      {children}
    </Button>
  );
}
