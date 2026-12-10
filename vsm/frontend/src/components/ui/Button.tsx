import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vsm-focus-ring)] disabled:cursor-wait disabled:opacity-65",
  {
    variants: {
      variant: {
        primary:
          "min-h-[2.9rem] rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-primary)] px-4 py-3 text-[var(--vsm-text-on-brand)] hover:bg-[var(--vsm-brand-primary-hover)]",
        secondary:
          "min-h-[2.9rem] rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] px-4 py-3 text-[var(--vsm-text-primary)] hover:border-[var(--vsm-border-strong)] hover:bg-[var(--vsm-surface-subtle)]",
        link: "rounded-[var(--vsm-radius-sm)] px-1 py-0.5 text-[var(--vsm-brand-primary)] underline-offset-4 hover:text-[var(--vsm-brand-primary-hover)] hover:underline",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      fullWidth: false,
    },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  fullWidth,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, fullWidth }), className)}
      type={type}
      {...props}
    />
  );
}
