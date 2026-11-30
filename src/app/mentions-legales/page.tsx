import React from "react";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { fr } from "@/content/fr";

export default function LegalPage() {
  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container className="flex flex-col gap-[var(--space-8)]">
        <div className="flex flex-col gap-[var(--space-2)] max-w-3xl">
          <h1 className="text-[var(--text-on-dark)]">{fr.legal.title}</h1>
          <p className="text-lg text-[var(--text-muted-on-dark)]">
            {fr.legal.subtitle}
          </p>
        </div>

        <Card className="max-w-3xl flex flex-col gap-[var(--space-6)] leading-relaxed">
          <section className="flex flex-col gap-[var(--space-2)]">
            <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)]">
              1. Éditeur de la plateforme
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              La plateforme{" "}
              <span className="font-semibold text-[var(--text-on-dark)]">
                {siteConfig.name}
              </span>{" "}
              est un service de publication et de consultation d’avis vérifiés sur les enseignants.
            </p>
          </section>

          <section className="flex flex-col gap-[var(--space-2)]">
            <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)]">
              2. Principe de vérification et protection des données
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Les justificatifs d’inscription et documents d’identité déposés sont stockés dans un espace de stockage chiffré et privé. Ils sont strictement réservés à l’équipe de vérification et ne sont jamais rendus publics.
            </p>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Conformément au principe d’anonymat de la plateforme, les avis publiés n’affichent jamais le nom ni les identifiants de l’étudiant(e) auteur.
            </p>
          </section>

          <section className="flex flex-col gap-[var(--space-2)]">
            <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)]">
              3. Crédits et technologies
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Polices typographiques : Bricolage Grotesque (Google Fonts) et Inter (Google Fonts). Icônes : Lucide Icons. Stack technique : Next.js, React, TypeScript, Supabase, Tailwind CSS.
            </p>
          </section>
        </Card>
      </Container>
    </div>
  );
}
