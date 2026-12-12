import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-[var(--vsm-radius-lg)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-6 shadow-[var(--vsm-shadow-card)] sm:p-8",
        className,
      )}
      {...props}
    />
  );
}
