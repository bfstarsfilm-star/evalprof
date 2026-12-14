"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/ui/search-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterPanel, FilterState } from "@/components/ui/filter-panel";
import { searchTeachers, TeacherWithDetails } from "@/lib/data/teachers";
import { Institution } from "@/types/database";
import { fr } from "@/content/fr";
import { SlidersHorizontal, PlusCircle, ArrowRight, X } from "lucide-react";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get("q") || "";
  const sansAvisParam = searchParams.get("sans_avis") === "1";
  const paysParam = searchParams.get("pays") || "";
  const etablissementParam = searchParams.get("etablissement") || "";
  const filiereParam = searchParams.get("filiere") || "";
  const verifiesParam = searchParams.get("verifies") === "1";
  const verifiedReviewsParam = searchParams.get("verified_reviews") === "1";
  const minRatingParam = parseFloat(searchParams.get("min_rating") || "0") || 0;
  const sortByParam = (searchParams.get("sort_by") as any) || "rating";

  const [results, setResults] = useState<TeacherWithDetails[]>([]);
  const [visibleCount, setVisibleCount] = useState(15);
  const [countries, setCountries] = useState<string[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const loadResults = useCallback(async () => {
    setIsLoading(true);
    try {
      const all = await searchTeachers(initialQ);

      const countrySet = new Set<string>();
      const instMap = new Map<string, Institution>();
      for (const t of all) {
        for (const inst of t.institutions) {
          if (inst.country) countrySet.add(inst.country);
          if (!paysParam || inst.country === paysParam) {
            instMap.set(inst.id, inst);
          }
        }
      }

      setCountries(Array.from(countrySet).sort((a, b) => a.localeCompare(b, "fr")));
      setInstitutions(
        Array.from(instMap.values()).sort((a, b) => a.name.localeCompare(b.name, "fr"))
      );

      let filtered = all.filter((t) => {
        if (sansAvisParam && t.totalReviews > 0) return false;
        if (verifiesParam && t.status !== "verified") return false;
        if (paysParam && !t.institutions.some((i) => i.country === paysParam)) return false;
        if (etablissementParam && !t.institutions.some((i) => i.id === etablissementParam)) return false;
        if (minRatingParam > 0 && t.averageRating < minRatingParam) return false;
        if (
          filiereParam &&
          !t.courses.some((c) => c.name.toLowerCase().includes(filiereParam.toLowerCase()))
        ) {
          return false;
        }
        return true;
      });

      // Si pas de requête de recherche, tri alphabétique par défaut
      if (!initialQ && sortByParam === "rating" && !sansAvisParam) {
        filtered = [...filtered].sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));
      } else if (sortByParam === "reviews") {
        filtered = [...filtered].sort((a, b) => b.totalReviews - a.totalReviews);
      } else if (sortByParam === "name") {
        filtered = [...filtered].sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));
      }

      setResults(filtered);
    } finally {
      setIsLoading(false);
    }
  }, [
    initialQ,
    sansAvisParam,
    paysParam,
    etablissementParam,
    verifiesParam,
    minRatingParam,
    filiereParam,
    sortByParam,
  ]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleFilterChange = (next: FilterState) => {
    const params = new URLSearchParams();
    if (initialQ) params.set("q", initialQ);
    if (sansAvisParam) params.set("sans_avis", "1");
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
    router.replace(qs ? `/recherche?${qs}` : "/recherche", { scroll: false });
  };

  const handleSearchSubmit = (q: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (q) {
      params.set("q", q);
    } else {
      params.delete("q");
    }
    const qs = params.toString();
    router.replace(qs ? `/recherche?${qs}` : "/recherche", { scroll: false });
  };

  const removeFilter = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    const qs = params.toString();
    router.replace(qs ? `/recherche?${qs}` : "/recherche", { scroll: false });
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

  const activeFilterChips = [
    sansAvisParam ? { key: "sans_avis", label: "Sans avis" } : null,
    paysParam ? { key: "pays", label: paysParam } : null,
    verifiesParam ? { key: "verifies", label: "Vérifiés uniquement" } : null,
    filiereParam ? { key: "filiere", label: filiereParam } : null,
  ].filter(Boolean) as { key: string; label: string }[];

  const visibleResults = results.slice(0, visibleCount);

  return (
    <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
      <Container className="flex flex-col gap-[var(--space-8)] max-w-4xl">
        {/* =========================================================================
            BLOC 1 : BARRE DE RECHERCHE LARGE + FILTRES + PUCES ACTIVES
            ========================================================================= */}
        <section className="flex flex-col gap-[var(--space-4)]">
          <h1 className="text-[var(--text-on-dark)] font-display text-2xl md:text-4xl font-bold">
            {sansAvisParam ? "Enseignants sans avis" : "Trouve un enseignant"}
          </h1>

          <div className="flex items-center gap-[var(--space-3)] w-full">
            <div className="flex-1">
              <SearchBar
                size="large"
                initialQuery={initialQ}
                onSearchSubmit={handleSearchSubmit}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`min-h-[48px] px-4 rounded-[var(--radius-md)] border flex items-center justify-center gap-2 text-small font-medium transition-colors shrink-0 ${
                isFilterOpen || activeFilterChips.length > 0
                  ? "bg-[var(--green)] text-[var(--on-green)] border-[var(--green)]"
                  : "bg-[var(--black-2)] text-[var(--text-on-dark)] border-[var(--line)] hover:border-[var(--green)]"
              }`}
              aria-label="Filtres"
            >
              <SlidersHorizontal className="h-5 w-5" />
              <span className="hidden sm:inline">Filtres</span>
            </button>
          </div>

          {/* Puces des filtres actifs */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-full)] bg-[var(--black-2)] border border-[var(--line)] text-xs text-[var(--text-on-dark)]"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={() => removeFilter(chip.key)}
                    className="hover:text-[var(--green)]"
                    aria-label={`Retirer le filtre ${chip.label}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Panneau de filtres déroulant */}
          {isFilterOpen && (
            <div className="pt-2 animate-fade-in">
              <FilterPanel
                filters={currentFilters}
                onChange={handleFilterChange}
                countries={countries}
                institutions={institutions}
                totalResults={results.length}
              />
            </div>
          )}
        </section>

        {/* =========================================================================
            BLOC 2 : RÉSULTATS EN CARTES SIMPLES (Nom, École, Note + Avis, Badge)
            ========================================================================= */}
        <section className="flex flex-col gap-[var(--space-4)]">
          {isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-md)]" />
              ))}
            </div>
          ) : results.length === 0 ? (
            /* État vide simplifié : « Aucun prof trouvé » + bouton « Ajouter ce prof » */
            <Card className="py-12 px-6 flex flex-col items-center text-center gap-4 bg-[var(--black-2)]">
              <p className="text-lg font-bold font-display text-[var(--text-on-dark)]">
                Aucun prof trouvé
              </p>
              <p className="text-small text-[var(--text-muted-on-dark)] max-w-sm">
                L’enseignant n’est pas encore listé ? Tu peux créer sa fiche pour être le premier à donner ton avis.
              </p>
              <Link href="/enseignants/nouveau">
                <Button variant="primary" className="gap-2">
                  <PlusCircle className="h-4 w-4" />
                  <span>Ajouter ce prof</span>
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="flex flex-col gap-2.5">
              <span className="text-xs text-[var(--text-muted-on-dark)] font-medium">
                {results.length} enseignant{results.length > 1 ? "s" : ""} trouvé{results.length > 1 ? "s" : ""}
              </span>

              {visibleResults.map((teacher) => {
                const instName = teacher.institutions[0]?.name || "Établissement non renseigné";

                return (
                  <Link
                    key={teacher.id}
                    href={
                      teacher.totalReviews === 0
                        ? `/enseignants/${teacher.id}?avis=1`
                        : `/enseignants/${teacher.id}`
                    }
                    className="block group"
                  >
                    <Card
                      hoverEffect
                      className="flex items-center justify-between gap-4 p-4 bg-[var(--black-2)] border-[var(--line)]"
                    >
                      {/* Nom et école */}
                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <span className="font-display font-semibold text-base text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors truncate">
                          {teacher.full_name}
                        </span>
                        <span className="text-xs text-[var(--text-muted-on-dark)] truncate">
                          {instName}
                        </span>
                      </div>

                      {/* Note et nombre d'avis (ou incitation douce si aucun avis) */}
                      {teacher.totalReviews === 0 ? (
                        <span className="text-xs font-semibold text-[var(--green)] shrink-0">
                          {fr.search.noReviewCta}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <StarRating rating={teacher.averageRating} size="sm" />
                            <span className="font-bold text-small text-[var(--text-on-dark)] tabular-nums">
                              {teacher.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <span className="text-xs text-[var(--text-muted-on-dark)] tabular-nums">
                            ({teacher.totalReviews})
                          </span>
                        </div>
                      )}

                      {/* Badge */}
                      <div className="hidden sm:block shrink-0">
                        {teacher.status === "verified" ? (
                          <Badge type="verified_teacher" />
                        ) : (
                          <Badge type="unverified" />
                        )}
                      </div>

                      <ArrowRight className="h-4 w-4 text-[var(--text-muted-on-dark)] group-hover:text-[var(--green)] group-hover:translate-x-1 transition-all shrink-0" />
                    </Card>
                  </Link>
                );
              })}

              {results.length > visibleCount && (
                <div className="pt-4 flex justify-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleCount((prev) => prev + 15)}
                  >
                    Voir plus de résultats
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </Container>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
          <Container className="flex flex-col gap-6">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-14 w-full" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </Container>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
