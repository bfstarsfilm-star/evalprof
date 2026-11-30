import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
  tone?: "dark" | "light";
}

export function Card({
  hoverEffect = false,
  tone = "dark",
  className = "",
  children,
  ...props
}: CardProps) {
  const toneClasses =
    tone === "light"
      ? "bg-[var(--white-soft)] border border-[var(--line-light)] text-[var(--text-on-light)]"
      : "bg-[var(--black-2)] border border-[var(--line)] text-[var(--text-on-dark)]";

  const hoverClasses = hoverEffect
    ? tone === "light"
      ? "card-hover hover:border-[var(--black)]"
      : "card-hover hover:bg-[var(--black-3)] hover:border-[rgba(142,240,176,0.4)]"
    : "";

  return (
    <div
      className={`rounded-[var(--radius-lg)] p-[var(--card-pad)] ${toneClasses} ${hoverClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
