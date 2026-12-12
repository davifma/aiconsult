import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, Ban, CheckCircle2, Info } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

const statusBannerVariants = cva(
  "flex items-start gap-3 rounded-[var(--vsm-radius-md)] border px-4 py-3 text-sm leading-6",
  {
    variants: {
      state: {
        success:
          "border-[var(--vsm-state-success-border)] bg-[var(--vsm-state-success-surface)] text-[var(--vsm-state-success-ink)]",
        error:
          "border-[var(--vsm-state-error-border)] bg-[var(--vsm-state-error-surface)] text-[var(--vsm-state-error-ink)]",
        warning:
          "border-[var(--vsm-state-warning-border)] bg-[var(--vsm-state-warning-surface)] text-[var(--vsm-state-warning-ink)]",
        info: "border-[var(--vsm-state-info-border)] bg-[var(--vsm-state-info-surface)] text-[var(--vsm-state-info-ink)]",
        unavailable:
          "border-[var(--vsm-state-unavailable-border)] bg-[var(--vsm-state-unavailable-surface)] text-[var(--vsm-state-unavailable-ink)]",
      },
    },
    defaultVariants: {
      state: "info",
    },
  },
);

const STATE_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  unavailable: Ban,
} as const;

export type StatusBannerProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof statusBannerVariants> & {
    state: keyof typeof STATE_ICONS;
  };

export function StatusBanner({
  state,
  className,
  children,
  role,
  ...props
}: StatusBannerProps) {
  const Icon = STATE_ICONS[state];
  const semanticRole = role ?? (state === "error" ? "alert" : "status");

  return (
    <div
      className={cn(statusBannerVariants({ state }), className)}
      role={semanticRole}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}
