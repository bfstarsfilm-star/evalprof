"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/ui/search-bar";
import { TeacherRankRow } from "@/components/ui/teacher-rank-row";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterPanel, FilterState } from "@/components/ui/filter-panel";
import { getRanking, RankedTeacher, TeacherWithDetails } from "@/lib/data/teachers";
import { Institution } from "@/types/database";
import { fr } from "@/content/fr";

function ClassementContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paysParam = searchParams.get("pays") || "";
  const etablissementParam = searchParams.get("etablissement") || "";
  const filiereParam = searchParams.get("filiere") || "";
  const verifiesParam = searchParams.get("verifies") === "1";
  const verifiedReviewsParam = searchParams.get("verified_reviews") === "1";
  const minRatingParam = parseFloat(searchParams.get("min_rating") || "0") || 0;
  const sortByParam = (searchParams.get("sort_by") as any) || "rating";

  const [items, setItems] = useState<RankedTeacher[]>([]);
  const [unranked, setUnranked] = useState<TeacherWithDetails[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [visibleCount, setVisibleCount] = useState(15);
  const [isLoading, setIsLoading] = useState(true);

  const loadRanking = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getRanking({
        country: paysParam || undefined,
        institutionId: etablissementParam || undefined,
        verifiedOnly: verifiesParam,
      });

      let filtered = res.items;

      if (minRatingParam > 0) {
        filtered = filtered.filter((t) => t.averageRating >= minRatingParam);
      }

      if (filiereParam) {
        filtered = filtered.filter((t) =>
          t.courses.some((c) =>
            c.name.toLowerCase().includes(filiereParam.toLowerCase())
          )
        );
      }

      if (sortByParam === "reviews") {
        filtered = [...filtered].sort((a, b) => b.totalReviews - a.totalReviews);
      } else if (sortByParam === "name") {
        filtered = [...filtered].sort((a, b) =>
          a.full_name.localeCompare(b.full_name, "fr")
        );
      }

      setItems(filtered);
      setUnranked(res.unranked || []);
      setCountries(res.countries);
      setInstitutions(res.institutions);
    } finally {
      setIsLoading(false);
    }
  }, [
    paysParam,
    etablissementParam,
    verifiesParam,
    minRatingParam,
    filiereParam,
    sortByParam,
  ]);

  useEffect(() => {
    loadRanking();
  }, [loadRanking]);

  const handleFilterChange = (next: FilterState) => {
    const params = new URLSearchParams();
    if (next.country) params.set("pays", next.country);
    if (next.institutionId) params.set("etablissement", next.institutionId);
    if (next.filiere) params.set("filiere", next.filiere);
    if (next.verifiedOnly) params.set("verifies", "1");
    if (next.verifiedReviewsOnly) params.set("verified_reviews", "1");
    if (next.minRating && next.minRating > 0) {
      params.set("min_rating", next.minRating.toString());
    }
    if (next.sortBy && next.sortBy !== "rating") {
      params.set("sort_by", next.sortBy);
    }

    const qs = params.toString();
    router.replace(qs ? `/classement?${qs}` : "/classement", { scroll: false });
  };

  const resetFilters = () => {
    setVisibleCount(15);
    router.replace("/classement", { scroll: false });
  };

  const currentFilters: FilterState = {
    country: paysParam,
    institutionId: etablissementParam,
    filiere: filiereParam,
    verifiedOnly: verifiesParam,
    verifiedReviewsOnly: verifiedReviewsParam,
    minRating: minRatingParam,
    sortBy: sortByParam,
  };

  const podiumTop3 = items.slice(0, 3);
  // Ordre visuel podium desktop : 2e à gauche, 1er au centre, 3e à droite
  const podiumDisplay =
    podiumTop3.length === 3
      ? [podiumTop3[1], podiumTop3[0], podiumTop3[2]]
      : podiumTop3;

  const desktopListItems = items.slice(3, 3 + visibleCount);
  const mobileListItems = items.slice(0, visibleCount);

  return (
    <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
      <Container className="flex flex-col gap-[var(--space-12)]">
        {/* En-tête de page */}
        <section className="flex flex-col gap-[var(--space-4)] max-w-3xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)] animate-pulse" />
            <span className="text-small text-[var(--text-muted-on-dark)]">
              {fr.ranking.updatedNotice}
            </span>
          </div>
          <h1 className="text-[var(--text-on-dark)] text-balance">
            Classement <span className="accent-end">général</span>
          </h1>
          <p className="text-lg text-[var(--text-muted-on-dark)] text-balance">
            {fr.ranking.subtitle}
          </p>
          <div className="pt-[var(--space-2)]">
            <SearchBar size="large" />
          </div>
        </section>

        {/* Panneau de filtres moderne unifié */}
        <section aria-label="Filtres du classement">
          <FilterPanel
            filters={currentFilters}
            onChange={handleFilterChange}
            countries={countries}
            institutions={institutions}
            totalResults={items.length}
          />
        </section>

        {/* Contenu */}
        {isLoading ? (
          <div className="flex flex-col gap-[var(--space-4)]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-[88px] w-full rounded-[var(--radius-lg)]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Card className="flex flex-col items-center text-center gap-[var(--space-4)] py-[var(--space-12)]">
            <p className="text-lg font-medium text-[var(--text-on-dark)]">
              {fr.ranking.emptyTitle}
            </p>
            <Button type="button" variant="primary" onClick={resetFilters}>
              {fr.ranking.resetFiltersButton}
            </Button>
          </Card>
        ) : (
          <>
            {/* Podium Desktop (3 premiers) */}
            {podiumTop3.length > 0 && (
              <section
                aria-label="Podium"
                className="hidden md:grid grid-cols-3 gap-[var(--space-6)] items-end"
              >
                {podiumDisplay.map((teacher) => {
                  const isFirst = teacher.rank === 1;
                  const instName =
                    teacher.institutions[0]?.name ||
                    "Établissement non renseigné";

                  return (
                    <Link
                      key={teacher.id}
                      href={`/enseignants/${teacher.id}`}
                      className="block group"
                    >
                      <Card
                        hoverEffect
                        className={`flex flex-col gap-[var(--space-4)] min-w-0 ${
                          isFirst
                            ? "border-[var(--green)] shadow-green py-[var(--space-8)]"
                            : "py-[var(--space-6)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-[var(--space-2)]">
                          <span className="w-10 h-10 rounded-full bg-[var(--green)] text-[var(--on-green)] font-display font-bold text-lg tabular-nums flex items-center justify-center shrink-0">
                            {teacher.rank}
                          </span>
                          {teacher.status === "verified" ? (
                            <Badge type="verified_teacher" />
                          ) : (
                            <Badge type="unverified" />
                          )}
                        </div>

                        <div className="min-w-0 flex flex-col gap-1">
                          <h2 className="font-display font-semibold text-xl text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors break-words-custom">
                            {teacher.full_name}
                          </h2>
                          <p className="text-small text-[var(--text-muted-on-dark)] break-words-custom">
                            {instName}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-[var(--space-2)] pt-[var(--space-2)] border-t border-[var(--line)]">
                          <div className="flex items-center gap-[var(--space-2)]">
                            <span className="font-display font-bold text-lg text-[var(--text-on-dark)] tabular-nums">
                              {teacher.averageRating > 0
                                ? teacher.averageRating.toFixed(1)
                                : "—"}
                            </span>
                            <StarRating
                              rating={teacher.averageRating}
                              size="sm"
                            />
                          </div>
                          <span className="text-small text-[var(--text-muted-on-dark)] tabular-nums">
                            {teacher.totalReviews}{" "}
                            {teacher.totalReviews > 1 ? "avis" : "avis"}
                          </span>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </section>
            )}

            {/* Liste complète Desktop (dès le 4e) */}
            <section
              aria-label="Suite du classement"
              className="hidden md:flex flex-col gap-[var(--space-3)]"
            >
              {desktopListItems.map((teacher) => (
                <TeacherRankRow
                  key={teacher.id}
                  teacher={teacher}
                  rank={teacher.rank}
                />
              ))}
            </section>

            {/* Liste Mobile complète (du 1er au N-ième) */}
            <section
              aria-label="Classement complet mobile"
              className="flex md:hidden flex-col gap-[var(--space-3)]"
            >
              {mobileListItems.map((teacher) => (
                <TeacherRankRow
                  key={teacher.id}
                  teacher={teacher}
                  rank={teacher.rank}
                />
              ))}
            </section>

            {/* Pagination progressive : Charger plus */}
            <div className="hidden md:flex justify-center pt-[var(--space-4)]">
              {3 + visibleCount < items.length && (
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setVisibleCount((prev) => prev + 15)}
                >
                  Charger plus d’enseignants
                </Button>
              )}
            </div>

            <div className="flex md:hidden justify-center pt-[var(--space-4)]">
              {visibleCount < items.length && (
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setVisibleCount((prev) => prev + 15)}
                >
                  Charger plus d’enseignants
                </Button>
              )}
            </div>

            {/* Section : Pas encore classés (enseignants sous le seuil d'avis, ex. IPERMIC) */}
            {unranked.length > 0 && (
              <section className="flex flex-col gap-[var(--space-6)] pt-[var(--space-8)] border-t border-[var(--line)]">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl md:text-2xl font-display font-bold text-[var(--text-on-dark)]">
                    Pas encore classés
                  </h2>
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Donne le premier avis pour les faire entrer au classement.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--space-4)]">
                  {unranked.map((teacher) => {
                    const instName =
                      teacher.institutions[0]?.name || "Établissement non renseigné";
                    const mainCourse = teacher.courses[0];
                    return (
                      <Card
                        key={teacher.id}
                        hoverEffect
                        className="flex flex-col justify-between gap-[var(--space-3)] bg-[var(--black-2)]"
                      >
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge type="unverified" />
                            <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                              0 avis
                            </span>
                          </div>
                          <h3 className="font-display font-semibold text-base text-[var(--text-on-dark)] break-words-custom">
                            {teacher.full_name}
                          </h3>
                          <p className="text-[0.8125rem] text-[var(--text-muted-on-dark)] break-words-custom">
                            {instName}
                          </p>
                          {mainCourse && (
                            <p className="text-xs text-[var(--text-muted-on-dark)] break-words-custom">
                              Module : {mainCourse.name}
                              {mainCourse.code ? ` (${mainCourse.code})` : ""}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[var(--line)]">
                          <Link href={`/enseignants/${teacher.id}`} className="block">
                            <Button variant="secondary" size="sm" className="w-full">
                              Donner mon avis
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </Container>
    </div>
  );
}

export default function ClassementPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
          <Container className="flex flex-col gap-[var(--space-4)]">
            <Skeleton className="h-12 w-64 rounded-[var(--radius-md)]" />
            <Skeleton className="h-6 w-96 rounded-[var(--radius-md)]" />
            <Skeleton className="h-[88px] w-full rounded-[var(--radius-lg)] mt-8" />
          </Container>
        </div>
      }
    >
      <ClassementContent />
    </Suspense>
  );
}
