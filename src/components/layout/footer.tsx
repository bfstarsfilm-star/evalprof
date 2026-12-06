"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { siteConfig } from "@/config/site";
import { fr } from "@/content/fr";
import { ChevronDown } from "lucide-react";

export function Footer() {
  const [evalprofOpen, setEvalprofOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);

  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--black-2)] py-[var(--space-10)] text-small text-[var(--text-muted-on-dark)]">
      <Container className="flex flex-col gap-[var(--space-8)]">
        {/* Grille Desktop 2 groupes + présentation / Accordéons sur Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-[var(--space-6)] md:gap-[var(--space-8)]">
          {/* Colonne marque */}
          <div className="md:col-span-5 flex flex-col gap-[var(--space-2)]">
            <span className="font-display font-bold text-lg text-[var(--white)]">
              {siteConfig.name}
            </span>
            <p className="text-small text-[var(--text-muted-on-dark)] max-w-sm leading-relaxed">
              {siteConfig.description}
            </p>
          </div>

          {/* Groupe 1 : Evalprof */}
          <div className="md:col-span-4 border-b border-[var(--line)] md:border-b-0 pb-[var(--space-4)] md:pb-0">
            {/* Mobile trigger */}
            <button
              type="button"
              onClick={() => setEvalprofOpen(!evalprofOpen)}
              className="flex md:hidden w-full items-center justify-between text-left font-semibold text-[var(--text-on-dark)] py-2"
              aria-expanded={evalprofOpen}
            >
              <span>Evalprof</span>
              <ChevronDown
                className={`h-4 w-4 text-[var(--text-muted-on-dark)] transition-transform duration-200 ${
                  evalprofOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Desktop header */}
            <span className="hidden md:block font-semibold text-[var(--text-on-dark)] mb-[var(--space-3)]">
              Evalprof
            </span>

            {/* Liste de liens */}
            <div
              className={`flex flex-col gap-[var(--space-2)] pt-2 md:pt-0 ${
                evalprofOpen ? "flex" : "hidden md:flex"
              }`}
            >
              <Link
                href="/verification"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Comment on vérifie les avis
              </Link>
              <Link
                href="/classement"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Comment on classe
              </Link>
              <Link
                href="/enseignants/nouveau"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Ajouter un prof
              </Link>
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Contact
              </a>
            </div>
          </div>

          {/* Groupe 2 : Légal */}
          <div className="md:col-span-3 pb-[var(--space-2)] md:pb-0">
            {/* Mobile trigger */}
            <button
              type="button"
              onClick={() => setLegalOpen(!legalOpen)}
              className="flex md:hidden w-full items-center justify-between text-left font-semibold text-[var(--text-on-dark)] py-2"
              aria-expanded={legalOpen}
            >
              <span>Légal</span>
              <ChevronDown
                className={`h-4 w-4 text-[var(--text-muted-on-dark)] transition-transform duration-200 ${
                  legalOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Desktop header */}
            <span className="hidden md:block font-semibold text-[var(--text-on-dark)] mb-[var(--space-3)]">
              Légal
            </span>

            {/* Liste de liens */}
            <div
              className={`flex flex-col gap-[var(--space-2)] pt-2 md:pt-0 ${
                legalOpen ? "flex" : "hidden md:flex"
              }`}
            >
              <Link
                href="/mentions-legales"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Conditions et confidentialité
              </Link>
              <Link
                href="/mentions-legales#charte"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                Charte des avis
              </Link>
              <Link
                href="/mentions-legales"
                className="hover:text-[var(--white)] underline-offset-4 hover:underline decoration-[var(--green)]"
              >
                {fr.common.legalNotice}
              </Link>
            </div>
          </div>
        </div>

        {/* Ligne finale : Tous droits réservés et email */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-[var(--space-2)] pt-[var(--space-4)] border-t border-[var(--line)] text-xs text-[var(--text-muted-on-dark)]">
          <span>
            © 2026 {siteConfig.name} — {fr.common.allRightsReserved}
          </span>
          <a
            href={`mailto:${siteConfig.contactEmail}`}
            className="hover:text-[var(--white)] underline decoration-[var(--green)]"
          >
            {siteConfig.contactEmail}
          </a>
        </div>
      </Container>
    </footer>
  );
}
