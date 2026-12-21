import { Card } from "@/components/ui/card";


export function GradientCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`block bg-secondary text-secondary-foreground p-4 ${className ?? ""}`}>
      {children}
    </Card>
  );
}
