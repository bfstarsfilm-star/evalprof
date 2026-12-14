"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/ui/search-bar";
import { TeacherRankRow } from "@/components/ui/teacher-rank-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { ArrowRight, ShieldCheck, Star } from "lucide-react";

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

        // 6 premiers profs de l'IPERMIC par ordre alphabétique pour le bloc de secours
        const ipermicList = allTeachers
          .filter((t) =>
            t.institutions.some(
              (i) => i.name.includes("IPERMIC") || (i.country && i.country.includes("Burkina"))
            )
          )
          .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"))
          .slice(0, 6);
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

  const hasRankedTeachers = topTeachers.filter((t) => t.totalReviews > 0).length >= 3;

  return (
    <div className="flex flex-col">
      {/* =========================================================================
          BLOC 1 : HERO
          ========================================================================= */}
      <section className="relative bg-[var(--black)] min-h-[70vh] md:min-h-[75vh] flex items-center py-[var(--section-y)] overflow-hidden">
        {/* Grille de points sobre */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(var(--line) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Projecteur vert discret 8% */}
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
          {/* Un seul objet flottant en verre sombre >= 1024px */}
          <div
            aria-hidden="true"
            className="hidden lg:flex pointer-events-none absolute top-8 right-12 z-10 hero-floating-card flex-col gap-1 p-3.5 rounded-[var(--radius-md)] bg-[rgba(18,20,18,0.7)] backdrop-blur-md border border-[var(--line)] shadow-dark"
          >
            <div className="flex items-center gap-1.5 text-[var(--green)]">
              <Star className="h-4 w-4 fill-[var(--green)]" />
              <span className="font-display font-bold text-sm text-[var(--text-on-dark)]">
                ★ 4,6
              </span>
            </div>
            <div className="flex items-center gap-1 text-[var(--green)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="text-[0.7rem] text-[var(--text-muted-on-dark)] font-medium">
                Avis vérifié
              </span>
            </div>
          </div>

          <div className="max-w-[760px] mx-auto text-center flex flex-col items-center gap-[var(--space-6)] relative z-20">
            {/* Nouveau balisage officiel Hero v4 */}
            <h1 className="hero-title animate-fade-in" style={{ animationDelay: "100ms" }}>
              <span className="hero-title__lead">Évalue tes profs</span>{" "}
              <span className="hero-title__mid">avec des</span>{" "}
              <span className="accent-end">
                avis vérifiés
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

            {/* Barre de recherche dominante */}
            <div
              className="animate-fade-in relative z-20 w-full pt-[var(--space-2)]"
              style={{ animationDelay: "200ms" }}
            >
              <SearchBar size="large" className="relative z-10" />
            </div>

            {/* Un seul lien secondaire : Voir le classement */}
            <div
              className="animate-fade-in relative z-10 flex items-center justify-center pt-[var(--space-2)]"
              style={{ animationDelay: "250ms" }}
            >
              <Link
                href="/classement"
                className="inline-flex items-center gap-[var(--space-2)] text-small font-semibold text-[var(--text-muted-on-dark)] hover:text-[var(--white)] underline-offset-8 hover:underline decoration-[var(--green)] decoration-2 transition-colors"
              >
                <span>{fr.home.secondaryLink}</span>
                <ArrowRight className="h-4 w-4 text-[var(--green)]" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* =========================================================================
          BLOC 2 : À LA UNE (Fusion : Les mieux notés OU Profs à noter)
          ========================================================================= */}
      <section className="bg-[var(--black-2)] py-[var(--section-y)] border-t border-[var(--line)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          {hasRankedTeachers ? (
            /* Cas 1 : Au moins 3 profs classés */
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
                <div className="flex flex-col gap-[var(--space-2)]">
                  <h2 className="text-[var(--text-on-dark)] font-display font-bold text-2xl md:text-3xl">
                    {fr.home.ratedSectionTitle}
                  </h2>
                  <p className="text-[var(--text-muted-on-dark)] text-small">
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
            </>
          ) : (
            /* Cas 2 : Moins de 3 profs classés -> Profs à noter (6 profs IPERMIC) */
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
                <div className="flex flex-col gap-[var(--space-2)]">
                  <h2 className="text-[var(--text-on-dark)] font-display font-bold text-2xl md:text-3xl">
                    {fr.home.unratedSectionTitle}
                  </h2>
                  <p className="text-[var(--text-muted-on-dark)] text-small">
                    Partage ton expérience et aide tes camarades à choisir leurs cours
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

              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--space-4)]">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 w-full rounded-[var(--radius-md)]" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--space-4)]">
                  {ipermicTeachers.map((teacher) => {
                    const firstCourse = teacher.courses?.[0];
                    return (
                      <Card
                        key={teacher.id}
                        hoverEffect
                        className="flex flex-col justify-between gap-[var(--space-4)] bg-[var(--black)] p-[var(--space-5)]"
                      >
                        <div className="flex flex-col gap-[var(--space-2)]">
                          <div className="flex items-center justify-between gap-2">
                            <Badge type="unverified" />
                            <span className="text-xs text-[var(--text-muted-on-dark)] italic">
                              Aucun avis pour l’instant
                            </span>
                          </div>
                          <h3 className="font-display font-semibold text-lg text-[var(--text-on-dark)] break-words-custom">
                            {teacher.full_name}
                          </h3>
                          {firstCourse && (
                            <p className="text-small text-[var(--text-muted-on-dark)] line-clamp-1">
                              {firstCourse.name}
                              {firstCourse.code ? ` (${firstCourse.code})` : ""}
                            </p>
                          )}
                        </div>

                        <Link href={`/enseignants/${teacher.id}?avis=1`}>
                          <Button variant="secondary" size="sm" className="w-full">
                            {fr.teachers.leaveReviewButton}
                          </Button>
                        </Link>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </Container>
      </section>

      {/* =========================================================================
          BLOC 3 : COMMENT ÇA MARCHE (Fond blanc, 3 étapes courtes + lien vérification)
          ========================================================================= */}
      <section className="bg-[var(--white)] text-[var(--text-on-light)] py-[var(--section-y)]">
        <Container className="flex flex-col gap-[var(--space-8)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-[var(--space-4)]">
            <div className="flex flex-col gap-[var(--space-2)] max-w-xl">
              <h2 className="text-[var(--text-on-light)] font-display font-bold text-2xl md:text-3xl">
                {fr.home.howItWorksTitle}
              </h2>
              <p className="text-[var(--text-muted-on-light)] text-small">
                {fr.home.howItWorksSubtitle}
              </p>
            </div>
            <Link
              href="/verification"
              className="inline-flex items-center gap-1.5 text-small font-semibold text-[var(--black)] hover:underline underline-offset-4 shrink-0"
            >
              <span>{fr.home.verifyLink}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-[var(--line-light)] border-t border-b border-[var(--line-light)]">
            {/* Ligne 1 : Preuve étudiante -> extrait réel badge */}
            <div className="py-[var(--space-6)] flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-4)] text-left">
              <div className="flex flex-col gap-1 max-w-xl">
                <h3 className="text-[var(--text-on-light)] font-display font-bold text-lg">
                  {fr.home.step1Title}
                </h3>
                <p className="text-small text-[var(--text-muted-on-light)] leading-snug">
                  {fr.home.step1Desc}
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--black)] px-3.5 py-2 w-fit">
                <Badge type="verified_student" />
              </div>
            </div>

            {/* Ligne 2 : Trouver son prof -> extrait réel ligne du classement */}
            <div className="py-[var(--space-6)] flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-4)] text-left">
              <div className="flex flex-col gap-1 max-w-xl">
                <h3 className="text-[var(--text-on-light)] font-display font-bold text-lg">
                  {fr.home.step2Title}
                </h3>
                <p className="text-small text-[var(--text-muted-on-light)] leading-snug">
                  {fr.home.step2Desc}
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--black)] text-[var(--white)] px-3.5 py-2 text-xs w-fit">
                <span className="font-bold text-[var(--green)]">N° 1</span>
                <span className="font-semibold">IPERMIC</span>
                <span className="text-[var(--text-muted-on-dark)]">Ouagadougou</span>
              </div>
            </div>

            {/* Ligne 3 : Donner son avis -> extrait réel rangée d'étoiles */}
            <div className="py-[var(--space-6)] flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-4)] text-left">
              <div className="flex flex-col gap-1 max-w-xl">
                <h3 className="text-[var(--text-on-light)] font-display font-bold text-lg">
                  {fr.home.step3Title}
                </h3>
                <p className="text-small text-[var(--text-muted-on-light)] leading-snug">
                  {fr.home.step3Desc}
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--black)] px-3.5 py-2 w-fit" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= 4
                        ? "fill-[var(--green)] text-[var(--green)]"
                        : "text-[var(--text-muted-on-dark)]"
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-xs font-bold text-[var(--white)] tabular-nums">
                  4,6
                </span>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* =========================================================================
          BLOC 4 : BANDE ENSEIGNANT (Bande fine)
          ========================================================================= */}
      <section className="bg-[var(--black-2)] border-t border-[var(--line)] py-[var(--space-6)]">
        <Container className="flex flex-col sm:flex-row items-center justify-between gap-[var(--space-4)] text-center sm:text-left">
          <p className="text-small text-[var(--text-on-dark)]">
            {fr.home.teacherBanner}
          </p>
          <Link href="/recherche">
            <Button variant="secondary" size="sm">
              Revendiquer ma fiche
            </Button>
          </Link>
        </Container>
      </section>

      {/* COMPOSANTS SECONDAIRES GARDÉS EN RÉSERVE HORS AFFICHAGE (Non rendus à l'écran) */}
      <div className="hidden" aria-hidden="true">
        {/* Réservé pour usage futur : carrousel avis récents */}
        {latestReviews.length > 0 && <span data-cached-reviews={latestReviews.length} />}
      </div>
    </div>
  );
}
