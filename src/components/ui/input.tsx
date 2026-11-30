import React from "react";
import { AlertCircle } from "lucide-react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  rightAdornment?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, rightAdornment, id, className = "", ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-[var(--space-2)]">
        {label && (
          <label
            htmlFor={inputId}
            className="text-small font-medium text-[var(--text-on-dark)] select-none"
          >
            {label}
          </label>
        )}
        <div className="relative w-full">
          <input
            ref={ref}
            id={inputId}
            className={`h-[var(--field-h)] min-h-[var(--field-h)] w-full px-[var(--space-4)] ${
              rightAdornment ? "pr-12" : ""
            } rounded-[var(--radius-md)] border bg-[var(--black-2)] text-[var(--text-on-dark)] transition-colors duration-[var(--dur-fast)] placeholder:text-[var(--text-muted-on-dark)] focus:outline-none ${
              error
                ? "border-[var(--error)] focus-visible:ring-2 focus-visible:ring-[var(--error)]"
                : "border-[var(--line)] focus:border-[var(--green)]"
            } ${className}`}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? `${inputId}-error`
                : helperText
                ? `${inputId}-helper`
                : undefined
            }
            {...props}
          />
          {rightAdornment && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
              {rightAdornment}
            </div>
          )}
        </div>
        {error && (
          <div
            id={`${inputId}-error`}
            className="flex items-center gap-[var(--space-1)] text-small text-[var(--error)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {!error && helperText && (
          <p
            id={`${inputId}-helper`}
            className="text-small text-[var(--text-muted-on-dark)]"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
