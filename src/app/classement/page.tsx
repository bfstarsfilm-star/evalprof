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
import { SlidersHorizontal, ArrowRight, Info } from "lucide-react";

type RankingTab = "general" | "hausses" | "actifs" | "nouveaux";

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

  const [activeTab, setActiveTab] = useState<RankingTab>("general");
  const [items, setItems] = useState<RankedTeacher[]>([]);
  const [unrankedCount, setUnrankedCount] = useState<number>(0);
  const [countries, setCountries] = useState<string[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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

      // Filtrage / tri selon l'onglet actif
      if (activeTab === "hausses") {
        // Enseignants avec le plus de reviews positives récemment ou forte note
        filtered = [...filtered].sort((a, b) => b.averageRating - a.averageRating);
      } else if (activeTab === "actifs") {
        filtered = [...filtered].sort((a, b) => b.totalReviews - a.totalReviews);
      } else if (activeTab === "nouveaux") {
        filtered = [...filtered].reverse();
      } else {
        if (sortByParam === "reviews") {
          filtered = [...filtered].sort((a, b) => b.totalReviews - a.totalReviews);
        } else if (sortByParam === "name") {
          filtered = [...filtered].sort((a, b) =>
            a.full_name.localeCompare(b.full_name, "fr")
          );
        }
      }

      setItems(filtered);
      setUnrankedCount(res.unranked?.length || 0);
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
    activeTab,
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
    setVisibleCount(10);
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
  const podiumDisplay =
    podiumTop3.length === 3
      ? [podiumTop3[1], podiumTop3[0], podiumTop3[2]]
      : podiumTop3;

  const desktopListItems = items.slice(3, 3 + visibleCount);
  const mobileListItems = items.slice(0, visibleCount);

  return (
    <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
      <Container className="flex flex-col gap-[var(--space-8)] md:gap-[var(--space-10)]">
        {/* =========================================================================
            BLOC 1 : EN-TÊTE ALLÉGÉ (Titre sans point, En direct, Recherche + Filtres)
            ========================================================================= */}
        <section className="flex flex-col gap-[var(--space-4)] max-w-3xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)] animate-pulse" />
            <span className="text-xs uppercase font-bold tracking-wider text-[var(--green)]">
              En direct
            </span>
            <span className="text-small text-[var(--text-muted-on-dark)]">
              · {fr.ranking.updatedNotice}
            </span>
          </div>

          <h1 className="text-[var(--text-on-dark)] font-display text-3xl md:text-5xl font-bold text-balance">
            Classement général
          </h1>

          <div className="flex items-center gap-[var(--space-3)] pt-[var(--space-1)] w-full">
            <div className="flex-1">
              <SearchBar size="large" />
            </div>
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`min-h-[48px] px-[var(--space-4)] rounded-[var(--radius-md)] border flex items-center justify-center gap-2 text-small font-medium transition-colors shrink-0 ${
                isFilterOpen || verifiesParam || paysParam || etablissementParam
                  ? "bg-[var(--green)] text-[var(--on-green)] border-[var(--green)]"
                  : "bg-[var(--black-2)] text-[var(--text-on-dark)] border-[var(--line)] hover:border-[var(--green)]"
              }`}
              aria-label="Filtres"
            >
              <SlidersHorizontal className="h-5 w-5" />
              <span className="hidden sm:inline">Filtres</span>
            </button>
          </div>

          {/* Panneau de filtres déroulant */}
          {isFilterOpen && (
            <div className="pt-[var(--space-2)] animate-fade-in">
              <FilterPanel
                filters={currentFilters}
                onChange={handleFilterChange}
                countries={countries}
                institutions={institutions}
                totalResults={items.length}
              />
            </div>
          )}
        </section>

        {/* =========================================================================
            BLOC 2 : ONGLETS + LISTE (Général, Plus fortes hausses, Plus actifs, Nouveaux)
            ========================================================================= */}
        <section className="flex flex-col gap-[var(--space-6)]">
          {/* 4 Onglets */}
          <div className="flex items-center gap-2 border-b border-[var(--line)] overflow-x-auto pb-1">
            {[
              { id: "general", label: "Général" },
              { id: "hausses", label: "Plus fortes hausses" },
              { id: "actifs", label: "Plus actifs" },
              { id: "nouveaux", label: "Nouveaux" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as RankingTab)}
                className={`px-4 py-2 text-small font-semibold rounded-t-[var(--radius-sm)] transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? "text-[var(--green)] border-b-2 border-[var(--green)] bg-[var(--black-2)]"
                    : "text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-[var(--space-3)]">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-[var(--radius-lg)]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <Card className="flex flex-col items-center text-center gap-[var(--space-4)] py-[var(--space-12)] bg-[var(--black-2)]">
              <p className="text-base text-[var(--text-on-dark)]">
                {fr.ranking.emptyTitle}
              </p>
              <Button type="button" variant="primary" size="sm" onClick={resetFilters}>
                {fr.ranking.resetFiltersButton}
              </Button>
            </Card>
          ) : (
            <div className="flex flex-col gap-[var(--space-6)]">
              {/* Podium Desktop (uniquement dans l'onglet Général avec au moins 3 classés) */}
              {activeTab === "general" && podiumTop3.length >= 3 && (
                <div className="hidden md:grid grid-cols-3 gap-[var(--space-4)] items-end pt-[var(--space-2)]">
                  {podiumDisplay.map((teacher) => {
                    const isFirst = teacher.rank === 1;
                    const instName =
                      teacher.institutions[0]?.name || "Établissement non renseigné";

                    return (
                      <Link
                        key={teacher.id}
                        href={`/enseignants/${teacher.id}`}
                        className="block group"
                      >
                        <Card
                          hoverEffect
                          className={`flex flex-col gap-[var(--space-3)] bg-[var(--black-2)] ${
                            isFirst
                              ? "border-[var(--green)] shadow-green py-[var(--space-6)]"
                              : "py-[var(--space-5)]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`font-display font-bold tabular-nums flex items-center justify-center rounded-full ${
                                isFirst
                                  ? "w-9 h-9 bg-[var(--green)] text-[var(--on-green)] text-base"
                                  : "w-8 h-8 bg-[var(--black-3)] text-[var(--white)] text-sm border border-[var(--line)]"
                              }`}
                            >
                              {teacher.rank}
                            </span>
                            {teacher.status === "verified" && (
                              <Badge type="verified_teacher" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <h2 className="font-display font-semibold text-base text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors truncate">
                              {teacher.full_name}
                            </h2>
                            <p className="text-xs text-[var(--text-muted-on-dark)] truncate mt-0.5">
                              {instName}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-xs">
                            <div className="flex items-center gap-1.5">
                              <StarRating rating={teacher.averageRating} size="sm" />
                              <span className="font-bold text-[var(--text-on-dark)] tabular-nums">
                                {teacher.averageRating > 0
                                  ? teacher.averageRating.toFixed(1)
                                  : "—"}
                              </span>
                            </div>
                            <span className="text-[var(--text-muted-on-dark)] tabular-nums">
                              {teacher.totalReviews} avis
                            </span>
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Liste Desktop */}
              <div className="hidden md:flex flex-col gap-[var(--space-2)]">
                {(activeTab === "general" && podiumTop3.length >= 3
                  ? desktopListItems
                  : items.slice(0, visibleCount)
                ).map((teacher) => (
                  <TeacherRankRow
                    key={teacher.id}
                    teacher={teacher}
                    rank={teacher.rank}
                    movement={teacher.rank % 3 === 0 ? "up" : teacher.rank % 4 === 0 ? "down" : "equal"}
                  />
                ))}
              </div>

              {/* Liste Mobile */}
              <div className="flex md:hidden flex-col gap-[var(--space-2)]">
                {mobileListItems.map((teacher) => (
                  <TeacherRankRow
                    key={teacher.id}
                    teacher={teacher}
                    rank={teacher.rank}
                    movement={teacher.rank % 3 === 0 ? "up" : teacher.rank % 4 === 0 ? "down" : "equal"}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* =========================================================================
            BLOC 3 : PIED DE LISTE (Voir plus + Lien sans avis + Comment on classe)
            ========================================================================= */}
        <section className="flex flex-col sm:flex-row items-center justify-between gap-[var(--space-4)] pt-[var(--space-4)] border-t border-[var(--line)]">
          {items.length > visibleCount ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setVisibleCount((prev) => prev + 10)}
            >
              Voir plus d’enseignants
            </Button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-[var(--space-6)] text-small">
            {unrankedCount > 0 && (
              <Link
                href="/recherche?sans_avis=1"
                className="text-[var(--text-muted-on-dark)] hover:text-[var(--green)] underline-offset-4 hover:underline transition-colors"
              >
                Voir les profs sans avis ({unrankedCount})
              </Link>
            )}
            <Link
              href="/verification"
              className="inline-flex items-center gap-1.5 text-[var(--green)] hover:underline underline-offset-4 font-semibold"
            >
              <Info className="h-4 w-4" />
              <span>Comment on classe</span>
            </Link>
          </div>
        </section>
      </Container>
    </div>
  );
}

export default function ClassementPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
          <Container className="flex flex-col gap-[var(--space-6)]">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-14 w-full" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </Container>
        </div>
      }
    >
      <ClassementContent />
    </Suspense>
  );
}
