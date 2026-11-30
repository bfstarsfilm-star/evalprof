import React from "react";

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Container({ className = "", children, ...props }: ContainerProps) {
  return (
    <div
      className={`w-full max-w-[1120px] mx-auto px-[var(--gutter)] min-w-0 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
