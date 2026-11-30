"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { SearchBar } from "@/components/ui/search-bar";
import { TeacherRankRow } from "@/components/ui/teacher-rank-row";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterPanel, FilterState } from "@/components/ui/filter-panel";
import { searchTeachers, TeacherWithDetails } from "@/lib/data/teachers";
import { Institution } from "@/types/database";
import { fr } from "@/content/fr";
import { PlusCircle } from "lucide-react";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get("q") || "";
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

      setCountries(
        Array.from(countrySet).sort((a, b) => a.localeCompare(b, "fr"))
      );
      setInstitutions(
        Array.from(instMap.values()).sort((a, b) =>
          a.name.localeCompare(b.name, "fr")
        )
      );

      let filtered = all.filter((t) => {
        if (verifiesParam && t.status !== "verified") return false;
        if (
          paysParam &&
          !t.institutions.some((i) => i.country === paysParam)
        ) {
          return false;
        }
        if (
          etablissementParam &&
          !t.institutions.some((i) => i.id === etablissementParam)
        ) {
          return false;
        }
        if (minRatingParam > 0 && t.averageRating < minRatingParam) {
          return false;
        }
        if (
          filiereParam &&
          !t.courses.some((c) =>
            c.name.toLowerCase().includes(filiereParam.toLowerCase())
          )
        ) {
          return false;
        }
        return true;
      });

      if (sortByParam === "reviews") {
        filtered = [...filtered].sort((a, b) => b.totalReviews - a.totalReviews);
      } else if (sortByParam === "name") {
        filtered = [...filtered].sort((a, b) =>
          a.full_name.localeCompare(b.full_name, "fr")
        );
      }

      setResults(filtered);
    } finally {
      setIsLoading(false);
    }
  }, [
    initialQ,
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

  const resetFilters = () => {
    router.replace(initialQ ? `/recherche?q=${encodeURIComponent(initialQ)}` : "/recherche", {
      scroll: false,
    });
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

  return (
    <div className="bg-[var(--black)] min-h-screen py-[var(--section-y)]">
      <Container className="flex flex-col gap-[var(--space-12)]">
        {/* En-tête de page */}
        <section className="flex flex-col gap-[var(--space-4)] max-w-3xl">
          <h1 className="text-[var(--text-on-dark)] text-balance">
            {fr.teachers.searchTitle}
          </h1>
          <p className="text-lg text-[var(--text-muted-on-dark)] text-balance">
            Trouve un enseignant par nom, école ou filière pour consulter ou déposer un avis vérifié.
          </p>
          <div className="pt-[var(--space-2)]">
            <SearchBar
              size="large"
              initialQuery={initialQ}
              onSearchSubmit={handleSearchSubmit}
            />
          </div>
        </section>

        {/* Panneau de filtres moderne */}
        <section aria-label="Filtres de recherche">
          <FilterPanel
            filters={currentFilters}
            onChange={handleFilterChange}
            countries={countries}
            institutions={institutions}
            totalResults={results.length}
          />
        </section>

        {/* Résultats */}
        <section aria-label="Résultats de recherche">
          {isLoading ? (
            <div className="flex flex-col gap-[var(--space-3)]">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-[88px] w-full rounded-[var(--radius-lg)]"
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <Card className="flex flex-col items-center text-center gap-[var(--space-4)] py-[var(--space-12)]">
              <p className="text-lg font-medium text-[var(--text-on-dark)]">
                {initialQ
                  ? `Aucun résultat pour « ${initialQ} »`
                  : fr.ranking.emptyTitle}
              </p>
              <p className="text-small text-[var(--text-muted-on-dark)] max-w-md text-balance">
                Le professeur que tu cherches n’est pas encore référencé ? Tu peux créer sa fiche dès maintenant.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-[var(--space-3)] pt-[var(--space-2)]">
                <Button type="button" variant="secondary" onClick={resetFilters}>
                  {fr.ranking.resetFiltersButton}
                </Button>
                <Link href="/enseignants/nouveau">
                  <Button
                    type="button"
                    variant="primary"
                    className="inline-flex items-center gap-2"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>{fr.teachers.addTeacherButton}</span>
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="flex flex-col gap-[var(--space-3)]">
              <div className="flex items-center justify-between pb-[var(--space-2)]">
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  {results.length} enseignant{results.length > 1 ? "s" : ""}{" "}
                  trouvé{results.length > 1 ? "s" : ""}
                </p>
                <Link
                  href="/enseignants/nouveau"
                  className="inline-flex items-center gap-1.5 text-small font-semibold text-[var(--green)] hover:underline"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>{fr.teachers.addTeacherButton}</span>
                </Link>
              </div>

              {results.slice(0, visibleCount).map((teacher) => (
                <TeacherRankRow key={teacher.id} teacher={teacher} />
              ))}

              {visibleCount < results.length && (
                <div className="flex justify-center pt-[var(--space-4)]">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={() => setVisibleCount((prev) => prev + 15)}
                  >
                    Voir plus d’enseignants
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
          <Container className="flex flex-col gap-[var(--space-4)]">
            <Skeleton className="h-12 w-64 rounded-[var(--radius-md)]" />
            <Skeleton className="h-6 w-96 rounded-[var(--radius-md)]" />
            <Skeleton className="h-[88px] w-full rounded-[var(--radius-lg)] mt-8" />
          </Container>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
