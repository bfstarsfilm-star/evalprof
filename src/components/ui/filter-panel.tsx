"use client";

import React, { useState, useEffect } from "react";
import { SlidersHorizontal, X, Check } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxOption } from "@/components/ui/combobox";

export interface FilterState {
  country?: string;
  institutionId?: string;
  filiere?: string;
  module?: string;
  minRating?: number;
  verifiedOnly?: boolean;
  verifiedReviewsOnly?: boolean;
  sortBy?: "rating" | "reviews" | "recent" | "name";
}

export interface FilterPanelProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  countries?: string[];
  institutions?: Array<{ id: string; name: string; country?: string | null }>;
  filieres?: string[];
  modules?: string[];
  totalResults?: number;
  className?: string;
}

const DEFAULT_AFRICAN_COUNTRIES = [
  "Burkina Faso",
  "Bénin",
  "Cameroun",
  "Centrafrique",
  "Comores",
  "Congo-Brazzaville",
  "Côte d’Ivoire",
  "Djibouti",
  "Gabon",
  "Guinée",
  "Madagascar",
  "Mali",
  "Mauritanie",
  "Niger",
  "RDC",
  "Rwanda",
  "Sénégal",
  "Tchad",
  "Togo",
];

const DEFAULT_FILIERES = [
  "Journalisme",
  "Marketing",
  "Communication des organisations",
  "Relations presse",
  "Ressources humaines",
  "Gestion de projets",
  "Informatique",
  "Droit",
  "Économie",
];

export function FilterPanel({
  filters,
  onChange,
  countries = [],
  institutions = [],
  filieres = DEFAULT_FILIERES,
  modules = [],
  totalResults,
  className = "",
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  // Compute active filters count
  const activeCount = [
    localFilters.country,
    localFilters.institutionId,
    localFilters.filiere,
    localFilters.module,
    localFilters.minRating && localFilters.minRating > 0,
    localFilters.verifiedOnly,
    localFilters.verifiedReviewsOnly,
    localFilters.sortBy && localFilters.sortBy !== "rating",
  ].filter(Boolean).length;

  const appliedActiveCount = [
    filters.country,
    filters.institutionId,
    filters.filiere,
    filters.module,
    filters.minRating && filters.minRating > 0,
    filters.verifiedOnly,
    filters.verifiedReviewsOnly,
    filters.sortBy && filters.sortBy !== "rating",
  ].filter(Boolean).length;

  // Build Country Options (Burkina Faso first, then Africa alphabetically, then others)
  const allCountryNames = Array.from(
    new Set(["Burkina Faso", ...countries, ...DEFAULT_AFRICAN_COUNTRIES])
  );

  const countryOptions: ComboboxOption[] = [
    { value: "", label: "Tous les pays", group: "" },
    ...allCountryNames.map((c) => ({
      value: c,
      label: c,
      group:
        c === "Burkina Faso"
          ? "Prioritaire"
          : DEFAULT_AFRICAN_COUNTRIES.includes(c)
          ? "Afrique"
          : "Autres pays",
    })),
  ];

  // Filter Institutions by selected country
  const filteredInstitutions = localFilters.country
    ? institutions.filter(
        (inst) => !inst.country || inst.country === localFilters.country
      )
    : institutions;

  const institutionOptions: ComboboxOption[] = [
    { value: "", label: "Tous les établissements" },
    ...filteredInstitutions.map((inst) => ({
      value: inst.id,
      label: inst.name,
    })),
  ];

  const handleApply = () => {
    onChange(localFilters);
    setIsOpen(false);
  };

  const handleReset = () => {
    const empty: FilterState = {
      country: "",
      institutionId: "",
      filiere: "",
      module: "",
      minRating: 0,
      verifiedOnly: false,
      verifiedReviewsOnly: false,
      sortBy: "rating",
    };
    setLocalFilters(empty);
    onChange(empty);
    setIsOpen(false);
  };

  const removeFilter = (key: keyof FilterState) => {
    const updated = { ...filters, [key]: undefined };
    if (key === "minRating") updated.minRating = 0;
    if (key === "verifiedOnly") updated.verifiedOnly = false;
    if (key === "verifiedReviewsOnly") updated.verifiedReviewsOnly = false;
    onChange(updated);
  };

  // Active filter label resolution for chips
  const activeChips: Array<{ key: keyof FilterState; label: string }> = [];
  if (filters.country) {
    activeChips.push({ key: "country", label: filters.country });
  }
  if (filters.institutionId) {
    const inst = institutions.find((i) => i.id === filters.institutionId);
    activeChips.push({
      key: "institutionId",
      label: inst ? inst.name : "Établissement",
    });
  }
  if (filters.filiere) {
    activeChips.push({ key: "filiere", label: filters.filiere });
  }
  if (filters.module) {
    activeChips.push({ key: "module", label: filters.module });
  }
  if (filters.minRating && filters.minRating > 0) {
    activeChips.push({ key: "minRating", label: `Note ≥ ${filters.minRating}★` });
  }
  if (filters.verifiedOnly) {
    activeChips.push({ key: "verifiedOnly", label: "Professeurs vérifiés" });
  }
  if (filters.verifiedReviewsOnly) {
    activeChips.push({ key: "verifiedReviewsOnly", label: "Avis vérifiés" });
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* Row with trigger button */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative inline-flex items-center gap-2 h-[var(--field-h)] px-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-2)] text-[var(--text-on-dark)] hover:border-[var(--green)] hover:bg-[var(--black-3)] transition-colors cursor-pointer select-none shrink-0"
          aria-label="Ouvrir les filtres avancés"
        >
          <SlidersHorizontal className="h-4 w-4 text-[var(--green)]" />
          <span className="text-small font-semibold">Filtres</span>
          {appliedActiveCount > 0 && (
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[var(--green)] text-[var(--on-green)] text-[0.75rem] font-bold">
              {appliedActiveCount}
            </span>
          )}
        </button>

        {/* Horizontal scroll of active chips */}
        {activeChips.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 min-w-0">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--black-3)] border border-[var(--line)] text-small text-[var(--text-on-dark)] shrink-0"
              >
                <span className="truncate max-w-[160px]">{chip.label}</span>
                <button
                  type="button"
                  onClick={() => removeFilter(chip.key)}
                  className="p-0.5 hover:text-[var(--error)] cursor-pointer"
                  aria-label={`Supprimer le filtre ${chip.label}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={handleReset}
              className="text-small text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] hover:underline shrink-0 px-2 cursor-pointer"
            >
              Tout effacer
            </button>
          </div>
        )}
      </div>

      {/* Drawer / Sheet */}
      <Sheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        side="right"
        title="Filtres"
        description="Affine les résultats selon tes critères précis."
        footer={
          <div className="flex items-center justify-between gap-3 py-3">
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="shrink-0"
            >
              Réinitialiser
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleApply}
              className="flex-1"
            >
              {totalResults !== undefined
                ? `Voir les ${totalResults} résultats`
                : "Appliquer les filtres"}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6 py-2">
          {/* 1. Pays */}
          <Combobox
            label="Pays"
            options={countryOptions}
            value={localFilters.country || ""}
            onChange={(val) =>
              setLocalFilters((prev) => ({
                ...prev,
                country: val,
                institutionId: "",
              }))
            }
            placeholder="Tous les pays"
            searchPlaceholder="Chercher un pays…"
          />

          {/* 2. Établissement */}
          <Combobox
            label="Établissement / Université"
            options={institutionOptions}
            value={localFilters.institutionId || ""}
            onChange={(val) =>
              setLocalFilters((prev) => ({ ...prev, institutionId: val }))
            }
            placeholder="Tous les établissements"
            searchPlaceholder="Chercher un établissement…"
          />

          {/* 3. Filière */}
          <div className="flex flex-col gap-2">
            <span className="text-small font-medium text-[var(--text-on-dark)]">
              Filière
            </span>
            <div className="flex flex-wrap gap-2">
              {filieres.map((f) => {
                const isSelected = localFilters.filiere === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        filiere: isSelected ? "" : f,
                      }))
                    }
                    className={`px-3 py-1.5 rounded-full text-small transition-colors cursor-pointer select-none ${
                      isSelected
                        ? "bg-[var(--green)] text-[var(--on-green)] font-semibold"
                        : "bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] hover:border-[var(--green)]"
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Note minimale */}
          <div className="flex flex-col gap-2">
            <span className="text-small font-medium text-[var(--text-on-dark)]">
              Note minimale
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Toutes", value: 0 },
                { label: "3★+", value: 3 },
                { label: "4★+", value: 4 },
                { label: "4.5★+", value: 4.5 },
              ].map((r) => {
                const isSelected = (localFilters.minRating || 0) === r.value;
                return (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        minRating: r.value,
                      }))
                    }
                    className={`h-11 rounded-[var(--radius-md)] text-small font-medium flex items-center justify-center transition-colors cursor-pointer select-none ${
                      isSelected
                        ? "bg-[var(--green)] text-[var(--on-green)] font-bold shadow-green"
                        : "bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] hover:border-[var(--green)]"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Toggles de vérification */}
          <div className="flex flex-col gap-3 pt-2 border-t border-[var(--line)]">
            <label className="flex items-center justify-between p-3 rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)] cursor-pointer select-none">
              <div className="flex flex-col pr-2">
                <span className="text-small font-semibold text-[var(--text-on-dark)]">
                  Professeurs vérifiés uniquement
                </span>
                <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                  Ayant revendiqué et validé leur fiche officielle
                </span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(localFilters.verifiedOnly)}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    verifiedOnly: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-[var(--green)] rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)] cursor-pointer select-none">
              <div className="flex flex-col pr-2">
                <span className="text-small font-semibold text-[var(--text-on-dark)]">
                  Avis avec preuves vérifiées
                </span>
                <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                  Basés sur des pièces d’inscription validées
                </span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(localFilters.verifiedReviewsOnly)}
                onChange={(e) =>
                  setLocalFilters((prev) => ({
                    ...prev,
                    verifiedReviewsOnly: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-[var(--green)] rounded cursor-pointer"
              />
            </label>
          </div>

          {/* 6. Trier par */}
          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--line)]">
            <span className="text-small font-medium text-[var(--text-on-dark)]">
              Trier les résultats
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Meilleure note", value: "rating" },
                { label: "Plus d’avis", value: "reviews" },
                { label: "Plus récents", value: "recent" },
                { label: "Nom (A-Z)", value: "name" },
              ].map((s) => {
                const isSelected = (localFilters.sortBy || "rating") === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        sortBy: s.value as any,
                      }))
                    }
                    className={`h-10 px-3 rounded-[var(--radius-md)] text-small transition-colors cursor-pointer select-none ${
                      isSelected
                        ? "bg-[var(--green)] text-[var(--on-green)] font-semibold"
                        : "bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] hover:border-[var(--green)]"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
