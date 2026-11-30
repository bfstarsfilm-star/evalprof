import React from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";

interface LogoProps {
  className?: string;
  asLink?: boolean;
}

export function Logo({ className = "", asLink = true }: LogoProps) {
  // Emplacement nommé LOGO_A_FOURNIR
  const content = (
    <span
      className={`font-display font-bold text-2xl tracking-tight text-[var(--white)] select-none ${className}`}
      data-testid="LOGO_A_FOURNIR"
    >
      {siteConfig.name}
    </span>
  );

  if (asLink) {
    return (
      <Link
        href="/"
        className="inline-flex items-center gap-[var(--space-2)] rounded-[var(--radius-sm)]"
        aria-label={`Accueil ${siteConfig.name}`}
      >
        {content}
      </Link>
    );
  }

  return content;
}
