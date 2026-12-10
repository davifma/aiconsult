import { useId, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export type FormFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
};

export function FormField({
  id,
  label,
  hint,
  error,
  className,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      <label
        className="block text-sm font-medium text-[var(--vsm-text-primary)]"
        htmlFor={fieldId}
      >
        {label}
      </label>
      <input
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={cn("vsm-input", className)}
        id={fieldId}
        {...inputProps}
      />
      {hint && (
        <p className="text-xs text-[var(--vsm-text-secondary)]" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-xs font-medium text-[var(--vsm-state-error-ink)]" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
