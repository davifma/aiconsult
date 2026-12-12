import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex max-w-full items-center gap-2 rounded-[var(--vsm-radius-md)] border px-3.5 py-2.5 text-sm font-medium leading-5",
  {
    variants: {
      tone: {
        governance:
          "border-[var(--vsm-brand-border-soft)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-ink)]",
        success:
          "border-[var(--vsm-state-success-border)] bg-[var(--vsm-state-success-surface)] text-[var(--vsm-state-success-ink)]",
        warning:
          "border-[var(--vsm-state-warning-border)] bg-[var(--vsm-state-warning-surface)] text-[var(--vsm-state-warning-ink)]",
        error:
          "border-[var(--vsm-state-error-border)] bg-[var(--vsm-state-error-surface)] text-[var(--vsm-state-error-ink)]",
        info: "border-[var(--vsm-state-info-border)] bg-[var(--vsm-state-info-surface)] text-[var(--vsm-state-info-ink)]",
        unavailable:
          "border-[var(--vsm-state-unavailable-border)] bg-[var(--vsm-state-unavailable-surface)] text-[var(--vsm-state-unavailable-ink)]",
      },
    },
    defaultVariants: {
      tone: "governance",
    },
  },
);

export type BadgeProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof badgeVariants> & {
    icon?: ReactNode;
  };

export function Badge({ tone, icon, className, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ tone }), className)} {...props}>
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </div>
  );
}
