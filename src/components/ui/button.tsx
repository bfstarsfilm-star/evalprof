import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      tone = "dark",
      size = "md",
      isLoading = false,
      disabled,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "relative inline-flex items-center justify-center font-semibold transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out)] select-none rounded-[var(--radius-full)] whitespace-nowrap";

    let sizeStyles = "min-h-[var(--btn-h)] px-[var(--btn-pad-x)] py-[var(--space-2)] text-base";
    if (size === "sm") {
      sizeStyles = "min-h-[40px] px-[var(--space-4)] py-[var(--space-1)] text-small";
    } else if (size === "lg") {
      sizeStyles = "min-h-[var(--btn-h)] px-[var(--space-8)] py-[var(--space-3)] text-base font-bold";
    }

    let variantStyles = "";
    if (variant === "primary") {
      variantStyles =
        tone === "light"
          ? "bg-[var(--black)] text-[var(--white)] hover:bg-[var(--black-3)] active:opacity-90"
          : "bg-[var(--green)] text-[var(--on-green)] hover:bg-[var(--green-hover)] active:bg-[var(--green-press)] btn-primary-glow";
    } else if (variant === "secondary") {
      variantStyles =
        tone === "light"
          ? "bg-transparent border border-[var(--text-on-light)] text-[var(--text-on-light)] hover:bg-[var(--white-soft)] active:opacity-90"
          : "bg-transparent border border-[var(--text-on-dark)] text-[var(--text-on-dark)] hover:bg-[var(--black-3)] active:opacity-90";
    } else if (variant === "ghost") {
      variantStyles =
        tone === "light"
          ? "bg-transparent font-medium text-[var(--text-on-light)] hover:underline decoration-[var(--black)] decoration-2 underline-offset-4"
          : "bg-transparent font-medium text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] decoration-2 underline-offset-4";
    }

    const disabledStyles =
      disabled || isLoading
        ? "opacity-50 cursor-not-allowed pointer-events-none"
        : "cursor-pointer";

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${sizeStyles} ${variantStyles} ${disabledStyles} ${className}`}
        {...props}
      >
        {isLoading && (
          <Loader2 className="mr-[var(--space-2)] h-4 w-4 animate-spin text-current" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
