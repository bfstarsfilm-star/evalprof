import React from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WarningBanner } from "@/components/ui/warning-banner";
import { Button } from "@/components/ui/button";
import { ShieldCheck, GraduationCap, School, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Comment on vérifie les avis",
  description:
    "Découvre comment Evalprof garantit l’authenticité des avis grâce à la vérification des pièces justificatives étudiantes et enseignantes",
};

export default function VerificationPage() {
  return (
    <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
      <Container className="flex flex-col gap-[var(--space-12)] max-w-4xl">
        {/* En-tête */}
        <section className="flex flex-col gap-[var(--space-3)]">
          <div className="inline-flex items-center gap-2 text-small font-semibold text-[var(--green)]">
            <ShieldCheck className="h-4 w-4" />
            <span>Transparence & Preuves</span>
          </div>
          <h1 className="text-[var(--text-on-dark)] font-display text-3xl md:text-5xl font-bold">
            Comment on vérifie les avis
          </h1>
          <p className="text-lg text-[var(--text-muted-on-dark)] max-w-2xl text-balance">
            Une note n’a de valeur que si on sait qui la donne. Sur Evalprof, chaque avis est rattaché à un niveau de confiance clair.
          </p>
        </section>

        {/* Section 1 : Les trois badges de confiance */}
        <section className="flex flex-col gap-[var(--space-6)]">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl md:text-2xl font-display font-bold text-[var(--text-on-dark)]">
              Les trois niveaux de confiance
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Chaque avis affiche publiquement l’un des trois badges suivants
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--space-4)]">
            {/* Badge 1 : Avis vérifié */}
            <Card className="flex flex-col gap-[var(--space-4)] border-[var(--green)] bg-[var(--black-2)]">
              <div className="flex items-center justify-between">
                <Badge type="verified_review" />
                <span className="text-xs text-[var(--green)] font-semibold">Niveau maximal</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-on-dark)]">
                Avis vérifié
              </h3>
              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                L’étudiant a fourni une pièce justificative prouvant son inscription dans l’établissement, et l’enseignant a revendiqué sa fiche en confirmant enseigner ce cours.
              </p>
            </Card>

            {/* Badge 2 : Étudiant vérifié */}
            <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)]">
              <div className="flex items-center justify-between">
                <Badge type="verified_student" />
                <span className="text-xs text-[var(--text-muted-on-dark)]">Étudiant certifié</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-on-dark)]">
                Étudiant vérifié
              </h3>
              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                L’auteur a prouvé son inscription officielle dans l’établissement. La fiche de l’enseignant n’a pas encore été revendiquée par ce dernier.
              </p>
            </Card>

            {/* Badge 3 : Non vérifié */}
            <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)]">
              <div className="flex items-center justify-between">
                <Badge type="unverified" />
                <span className="text-xs text-[var(--text-muted-on-dark)]">Sans pièce</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-on-dark)]">
                Non vérifié
              </h3>
              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                L’avis a été déposé sans document justificatif validé. Il reste visible pour la communauté mais n’a pas le même poids dans le classement.
              </p>
            </Card>
          </div>
        </section>

        {/* Section 2 : Bannière d'avertissement en exemple */}
        <section className="flex flex-col gap-[var(--space-4)]">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl md:text-2xl font-display font-bold text-[var(--text-on-dark)]">
              Fiches créées par des étudiants
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Lorsqu’un professeur n’a pas encore revendiqué sa fiche, nous affichons systématiquement cet avertissement
            </p>
          </div>

          <WarningBanner />
        </section>

        {/* Section 3 : Espace enseignants */}
        <section className="bg-[var(--black-2)] border border-[var(--line)] rounded-[var(--radius-lg)] p-[var(--space-8)] flex flex-col md:flex-row items-start md:items-center justify-between gap-[var(--space-6)]">
          <div className="flex flex-col gap-[var(--space-2)] max-w-xl">
            <div className="flex items-center gap-2 text-[var(--green)]">
              <School className="h-5 w-5" />
              <span className="text-xs uppercase font-bold tracking-wider">Pour les enseignants</span>
            </div>
            <h2 className="text-xl md:text-2xl font-display font-bold text-[var(--text-on-dark)]">
              Revendiquez votre profil officiel
            </h2>
            <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
              En revendiquant votre fiche avec un document professionnel (attestation de vacation, carte professionnelle ou arrêté de nomination), vous certifiez vos matières officielles et permettez aux avis d’obtenir le badge maximal Avis vérifié.
            </p>
          </div>

          <Link href="/recherche" className="shrink-0">
            <Button variant="primary">
              Trouver ma fiche
            </Button>
          </Link>
        </section>

        {/* Retour vers le classement */}
        <div className="flex items-center gap-[var(--space-4)] pt-[var(--space-4)] border-t border-[var(--line)]">
          <Link
            href="/classement"
            className="inline-flex items-center gap-2 text-small font-semibold text-[var(--green)] hover:underline"
          >
            <span>Consulter le classement général</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>
    </div>
  );
}
