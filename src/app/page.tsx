"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/ui/search-bar";
import { TeacherRankRow } from "@/components/ui/teacher-rank-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/rating";
import { WarningBanner } from "@/components/ui/warning-banner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getRanking,
  getLatestPublicReviews,
  searchTeachers,
  RankedTeacher,
  TeacherWithDetails,
  LatestReviewCard,
} from "@/lib/data/teachers";
import { fr } from "@/content/fr";
import { ArrowRight, ShieldCheck, Star, Sparkles } from "lucide-react";

export default function HomePage() {
  const [topTeachers, setTopTeachers] = useState<RankedTeacher[]>([]);
  const [ipermicTeachers, setIpermicTeachers] = useState<TeacherWithDetails[]>([]);
  const [latestReviews, setLatestReviews] = useState<LatestReviewCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [rankingRes, reviewsRes, allTeachers] = await Promise.all([
          getRanking(),
          getLatestPublicReviews(6),
          searchTeachers("IPERMIC"),
        ]);
        if (!active) return;
        setTopTeachers(rankingRes.items.slice(0, 5));
        setLatestReviews(reviewsRes);

        // 8 premiers profs réels de l'IPERMIC par ordre alphabétique
        const ipermicList = allTeachers
          .filter((t) =>
            t.institutions.some((i) =>
              i.name.includes("IPERMIC") || (i.country && i.country.includes("Burkina"))
            )
          )
          .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"))
          .slice(0, 8);
        setIpermicTeachers(ipermicList);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col">
      {/* Section 1 : Hero (fond noir, spotlight 8% + grille de points 30%) */}
      <section className="relative bg-[var(--black)] min-h-[75vh] md:min-h-[80vh] flex items-center py-[var(--section-y)] overflow-hidden">
        {/* Grille de points sobre */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(var(--line) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Projecteur (spotlight) vert discret 8% */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div
            className="w-[720px] h-[500px] rounded-full blur-3xl opacity-80"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(142,240,176,0.08) 0%, transparent 70%)",
            }}
          />
        </div>

        <Container className="relative z-10">
          {/* Objets flottants en verre sombre >= 1024px */}
          <div
            aria-hidden="true"
            className="hidden lg:flex pointer-events-none absolute -top-4 left-6 z-10 hero-floating-card flex-col gap-1 p-3.5 rounded-[var(--radius-md)] bg-[rgba(18,20,18,0.7)] backdrop-blur-md border border-[var(--line)] shadow-dark"
          >
            <div className="flex items-center gap-1.5 text-[var(--green)]">
              <Star className="h-4 w-4 fill-[var(--green)]" />
              <span className="font-display font-bold text-sm text-[var(--text-on-dark)]">
                ★ 4,6
              </span>
            </div>
            <span className="text-[0.7rem] text-[var(--text-muted-on-dark)] font-medium">
              Note certifiée
            </span>
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex pointer-events-none absolute top-12 right-6 z-10 hero-floating-card flex-col gap-1 p-3.5 rounded-[var(--radius-md)] bg-[rgba(18,20,18,0.7)] backdrop-blur-md border border-[var(--line)] shadow-dark"
            style={{ animationDelay: "3s" }}
          >
            <div className="flex items-center gap-1.5 text-[var(--green)]">
              <ShieldCheck className="h-4 w-4" />
              <span className="font-semibold text-xs text-[var(--text-on-dark)]">
                Avis vérifié
              </span>
            </div>
            <span className="text-[0.7rem] text-[var(--text-muted-on-dark)] font-medium">
              Attestation contrôlée
            </span>
          </div>

          <div className="max-w-[800px] mx-auto text-center flex flex-col items-center gap-[var(--space-6)] relative z-20">
            <span
              className="animate-fade-in inline-flex items-center gap-1.5 px-[var(--space-3)] py-[var(--space-1)] rounded-[var(--radius-full)] border border-[var(--green)] text-[var(--green)] text-[0.8125rem] font-semibold"
              style={{ animationDelay: "0ms" }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{fr.home.heroBadge}</span>
            </span>

            {/* Titre avec .accent-end, SVG tracé et bouclier */}
            <h1 className="hero-title animate-fade-in" style={{ animationDelay: "100ms" }}>
              <span className="hero-title__lead">Des avis d’étudiants,</span>{" "}
              <span className="accent-end">
                vérifiés.
                <svg
                  className="accent-end__underline"
                  viewBox="0 0 220 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M3 9 C 45 3, 90 12, 130 6 S 200 4, 217 8" />
                </svg>
              </span>
              <ShieldCheck className="accent-end__icon" aria-hidden="true" />
            </h1>

            <p
              className="animate-fade-in text-lg md:text-xl text-[var(--text-muted-on-dark)] max-w-2xl text-balance"
              style={{ animationDelay: "150ms" }}
            >
              {fr.home.heroSubtitle}
            </p>

            {/* Barre de recherche dominante avec halo focus */}
            <div
              className="animate-fade-in relative z-20 w-full pt-[var(--space-2)]"
              style={{ animationDelay: "200ms" }}
            >
              <SearchBar size="large" className="relative z-10" />
            </div>

            {/* Liens rapides */}
            <div
              className="animate-fade-in relative z-10 flex flex-wrap items-center justify-center gap-[var(--space-4)] pt-[var(--space-2)]"
              style={{ animationDelay: "250ms" }}
            >
              <Link href="/recherche">
                <Button variant="primary">{fr.home.searchButton}</Button>
              </Link>
              <Link href="/classement">
                <Button variant="secondary">{fr.home.secondaryLink}</Button>
              </Link>
              <Link href="/enseignants/nouveau">
                <Button variant="ghost">{fr.teachers.newTitle}</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Section : Les profs de l’IPERMIC (juste sous le hero) */}
      <section className="bg-[var(--black-2)] py-[var(--section-y)] border-t border-[var(--line)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
            <div className="flex flex-col gap-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)]" />
                <span className="text-xs uppercase tracking-wider font-bold text-[var(--green)]">
                  Burkina Faso · Enseignement Supérieur
                </span>
              </div>
              <h2 className="text-[var(--text-on-dark)] font-display font-bold text-2xl md:text-3xl">
                Les profs de l’IPERMIC
              </h2>
              <p className="text-[var(--text-muted-on-dark)] text-small max-w-2xl">
                Institut Panafricain d’Études et de Recherche sur les Médias, l’Information et la Communication · Ouagadougou
              </p>
            </div>
            <Link
              href="/recherche?q=IPERMIC"
              className="inline-flex items-center gap-[var(--space-2)] text-small font-semibold text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] decoration-2 underline-offset-4 shrink-0"
            >
              <span>Voir tous les profs</span>
              <ArrowRight className="h-4 w-4 text-[var(--green)]" />
            </Link>
          </div>

          {/* Défilement horizontal des cartes IPERMIC */}
          <div className="flex gap-[var(--space-4)] overflow-x-auto pb-[var(--space-4)] snap-x">
            {ipermicTeachers.map((teacher) => {
              return (
                <div
                  key={teacher.id}
                  className="snap-start shrink-0 w-[280px] sm:w-[320px] flex flex-col"
                >
                  <Card
                    hoverEffect
                    className="h-full flex flex-col justify-between gap-[var(--space-4)] bg-[var(--black)] relative overflow-hidden"
                  >
                    <div className="h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r from-[var(--green)] via-[rgba(142,240,176,0.4)] to-transparent" />
                    <div className="flex flex-col gap-[var(--space-3)] pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge type="unverified" />
                        <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                          Non revendiqué
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5 min-w-0">
                        <h3 className="font-display font-semibold text-lg text-[var(--text-on-dark)] break-words-custom">
                          {teacher.full_name}
                        </h3>
                        {teacher.courses && teacher.courses.length > 0 && (
                          <div className="flex flex-col gap-1 pt-0.5">
                            {teacher.courses.map((c) => (
                              <p
                                key={c.id}
                                className="text-small text-[var(--text-muted-on-dark)] leading-snug break-words-custom"
                              >
                                • {c.name}
                                {c.code ? ` (${c.code})` : ""}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-[var(--text-muted-on-dark)] italic pt-1">
                        Aucun avis pour l’instant
                      </p>
                    </div>

                    <div className="pt-[var(--space-3)] border-t border-[var(--line)]">
                      <Link href={`/enseignants/${teacher.id}`} className="block">
                        <Button variant="secondary" size="sm" className="w-full">
                          Donner mon avis
                        </Button>
                      </Link>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Section 2 : Aperçu du classement (fond noir) */}
      <section className="bg-[var(--black)] py-[var(--section-y)] border-t border-[var(--line)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
            <div className="flex flex-col gap-[var(--space-2)]">
              <h2 className="text-[var(--text-on-dark)]">{fr.ranking.homeTitle}</h2>
              <p className="text-[var(--text-muted-on-dark)]">
                {fr.ranking.subtitle}
              </p>
            </div>
            <Link
              href="/classement"
              className="inline-flex items-center gap-[var(--space-2)] text-small font-semibold text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] decoration-2 underline-offset-4 shrink-0"
            >
              <span>{fr.ranking.viewAll}</span>
              <ArrowRight className="h-4 w-4 text-[var(--green)]" />
            </Link>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-[var(--space-3)]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[88px] w-full rounded-[var(--radius-lg)]" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-[var(--space-3)]">
              {topTeachers.map((teacher) => (
                <TeacherRankRow
                  key={teacher.id}
                  teacher={teacher}
                  rank={teacher.rank}
                />
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Section 3 : Derniers avis (fond noir-2) */}
      <section className="bg-[var(--black-2)] py-[var(--section-y)] border-t border-[var(--line)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          <div className="flex flex-col gap-[var(--space-2)]">
            <h2 className="text-[var(--text-on-dark)]">Derniers avis</h2>
            <p className="text-[var(--text-muted-on-dark)]">
              Publiés sans identité d’auteur, avec leur niveau de confiance.
            </p>
          </div>

          <div className="flex gap-[var(--space-4)] overflow-x-auto pb-[var(--space-4)] snap-x">
            {latestReviews.map((review) => (
              <Link
                key={review.id}
                href={`/enseignants/${review.teacher_id}`}
                className="snap-start shrink-0 w-[300px] sm:w-[340px] block"
              >
                <Card hoverEffect className="h-full flex flex-col justify-between gap-[var(--space-4)] bg-[var(--black)]">
                  <div className="flex flex-col gap-[var(--space-3)]">
                    <div className="flex items-center justify-between gap-[var(--space-2)]">
                      <StarRating rating={review.rating} size="sm" />
                      <Badge
                        type={
                          review.confidence_level === "verified"
                            ? "verified_review"
                            : review.confidence_level === "student_verified"
                            ? "verified_student"
                            : "unverified"
                        }
                      />
                    </div>
                    <p className="text-small text-[var(--text-on-dark)] line-clamp-3">
                      « {review.comment} »
                    </p>
                  </div>

                  <div className="pt-[var(--space-3)] border-t border-[var(--line)] flex flex-col gap-0.5">
                    <span className="text-small font-semibold text-[var(--text-on-dark)] truncate">
                      {review.teacher_name}
                    </span>
                    <span className="text-small text-[var(--text-muted-on-dark)] truncate">
                      {review.display_author}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Section 4 : Comment ça marche (fond blanc) */}
      <section className="bg-[var(--white)] text-[var(--text-on-light)] py-[var(--section-y)]">
        <Container className="flex flex-col gap-[var(--space-12)]">
          <div className="flex flex-col gap-[var(--space-2)] max-w-2xl">
            <h2 className="text-[var(--text-on-light)]">
              {fr.home.howItWorksTitle}
            </h2>
            <p className="text-[var(--text-muted-on-light)]">
              {fr.home.howItWorksSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--space-6)]">
            {[
              {
                num: "1",
                title: "1. Prouve que tu es étudiant(e)",
                desc: "Prends une photo nette de ton attestation d’inscription ou de ta carte d’étudiant. Elle n’est jamais publiée.",
              },
              {
                num: "2",
                title: "2. Trouve ton professeur",
                desc: "Recherche sa fiche ou crée-la si elle n’existe pas encore, quelle que soit ton école ou université.",
              },
              {
                num: "3",
                title: "3. Donne ton avis",
                desc: "Ton avis est publié anonymement avec son niveau de confiance issu de la vérification.",
              },
            ].map((step) => (
              <Card key={step.num} tone="light" className="flex flex-col gap-[var(--space-4)]">
                <span className="w-10 h-10 rounded-full bg-[var(--black)] text-[var(--white)] font-display font-bold text-lg flex items-center justify-center">
                  {step.num}
                </span>
                <h3 className="text-[var(--text-on-light)] font-display font-bold">{step.title}</h3>
                <p className="text-[var(--text-muted-on-light)]">{step.desc}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Section 5 : Les niveaux de confiance (fond noir) */}
      <section className="bg-[var(--black)] py-[var(--section-y)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          <div className="flex flex-col gap-[var(--space-2)] max-w-2xl">
            <h2 className="text-[var(--text-on-dark)]">
              Les niveaux de confiance
            </h2>
            <p className="text-[var(--text-muted-on-dark)]">
              Chaque avis affiche clairement ce que la plateforme a pu vérifier.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--space-6)]">
            <Card className="flex flex-col gap-[var(--space-4)]">
              <div>
                <Badge type="verified_review" />
              </div>
              <p className="text-[var(--text-on-dark)]">
                L’étudiant(e) a prouvé son inscription, l’enseignant a confirmé son identité et ce cours précis.
              </p>
            </Card>

            <Card className="flex flex-col gap-[var(--space-4)]">
              <div>
                <Badge type="verified_student" />
              </div>
              <p className="text-[var(--text-on-dark)]">
                L’étudiant(e) est vérifié(e) dans cet établissement, mais l’enseignant n’a pas encore confirmé sa fiche.
              </p>
            </Card>

            <Card className="flex flex-col gap-[var(--space-4)]">
              <div>
                <Badge type="unverified" />
              </div>
              <p className="text-[var(--text-on-dark)]">
                Aucune pièce justificative n’a encore été validée pour cet avis.
              </p>
            </Card>
          </div>

          <WarningBanner />
        </Container>
      </section>

      {/* Section 6 : Vous êtes enseignant ? (fond blanc) */}
      <section className="bg-[var(--white)] text-[var(--text-on-light)] py-[var(--section-y)]">
        <Container>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-8)]">
            <div className="flex flex-col gap-[var(--space-3)] max-w-2xl">
              <h2 className="text-[var(--text-on-light)]">
                Vous êtes enseignant ?
              </h2>
              <p className="text-[var(--text-muted-on-light)]">
                Revendiquez votre fiche en quelques minutes pour confirmer vos établissements et vos cours. Les avis des étudiants restent anonymes et s’appuient sur des pièces vérifiées.
              </p>
            </div>
            <div className="shrink-0">
              <Link href="/recherche">
                <Button variant="primary" tone="light" size="lg">
                  Revendiquer votre fiche
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
