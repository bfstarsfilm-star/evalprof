import React from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { siteConfig } from "@/config/site";
import { fr } from "@/content/fr";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--black-2)] py-[var(--space-12)] text-small text-[var(--text-muted-on-dark)]">
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--space-8)]">
          {/* Colonne 1 : Nom + phrase */}
          <div className="flex flex-col gap-[var(--space-2)]">
            <span className="font-display font-bold text-lg text-[var(--white)]">
              {siteConfig.name}
            </span>
            <p className="text-small text-[var(--text-muted-on-dark)] max-w-xs">
              {siteConfig.description}
            </p>
          </div>

          {/* Colonne 2 : Liens */}
          <div className="flex flex-col gap-[var(--space-2)]">
            <span className="font-semibold text-[var(--text-on-dark)]">Explorer</span>
            <Link
              href="/classement"
              className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
            >
              {fr.ranking.navLabel}
            </Link>
            <Link
              href="/recherche"
              className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
            >
              {fr.teachers.searchTitle}
            </Link>
            <Link
              href="/enseignants/nouveau"
              className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
            >
              {fr.teachers.newTitle}
            </Link>
          </div>

          {/* Colonne 3 : Mentions légales & droits */}
          <div className="flex flex-col gap-[var(--space-2)]">
            <span className="font-semibold text-[var(--text-on-dark)]">Informations</span>
            <Link
              href="/mentions-legales"
              className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
            >
              {fr.common.legalNotice}
            </Link>
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
            >
              {siteConfig.contactEmail}
            </a>
            <p className="text-small text-[var(--text-muted-on-dark)] pt-[var(--space-2)]">
              © 2026 {siteConfig.name} — {fr.common.allRightsReserved}
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
