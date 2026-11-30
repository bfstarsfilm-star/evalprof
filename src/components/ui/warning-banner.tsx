import React from "react";
import { Info } from "lucide-react";
import { fr } from "@/content/fr";

interface WarningBannerProps {
  title?: string;
  message?: string;
  className?: string;
}

export function WarningBanner({
  title,
  message = fr.banner.unconfirmedTeacher,
  className = "",
}: WarningBannerProps) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--white)] text-[var(--text-on-dark)] text-base ${className}`}
    >
      <Info className="h-5 w-5 shrink-0 mt-[2px] text-[var(--white)]" aria-hidden="true" />
      <div className="flex flex-col gap-0.5">
        {title && <span className="font-bold text-[var(--white)]">{title}</span>}
        <p className="leading-relaxed text-[var(--text-on-dark)]">{message}</p>
      </div>
    </div>
  );
}
