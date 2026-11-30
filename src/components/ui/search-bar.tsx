"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, PlusCircle, ArrowRight } from "lucide-react";
import { searchTeachers, TeacherWithDetails } from "@/lib/data/teachers";
import { StarRating } from "@/components/ui/rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fr } from "@/content/fr";

export interface SearchBarProps {
  size?: "compact" | "large";
  initialQuery?: string;
  placeholder?: string;
  onSearchSubmit?: (query: string) => void;
  autoFocus?: boolean;
  className?: string;
  inputId?: string;
}

export function SearchBar({
  size = "large",
  initialQuery = "",
  placeholder = fr.search.placeholder,
  onSearchSubmit,
  autoFocus = false,
  className = "",
  inputId,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<TeacherWithDetails[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchTeachers(trimmed);
        setSuggestions(res.slice(0, 6));
        setIsOpen(true);
        setActiveIndex(-1);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const submitSearch = (targetQuery?: string) => {
    const q = (targetQuery ?? query).trim();
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(q);
    } else if (q) {
      router.push(`/recherche?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/recherche");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      setIsOpen(false);
      router.push(`/enseignants/${suggestions[activeIndex].id}`);
      return;
    }
    submitSearch();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length === 0 ? -1 : prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length === 0 ? -1 : prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const isLarge = size === "large";

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className={`relative flex items-center w-full bg-[var(--black-2)] border border-[var(--line)] focus-within:border-[var(--green)] focus-within:shadow-[0_0_24px_rgba(142,240,176,0.35)] transition-all duration-[var(--dur-fast)] ${
          isLarge
            ? "h-[64px] rounded-[var(--radius-full)] pl-[var(--space-4)] sm:pl-[var(--space-6)] pr-[var(--space-2)]"
            : "h-[48px] rounded-[var(--radius-md)] pl-[var(--space-3)] pr-[var(--space-3)]"
        }`}
      >
        <Search
          className={`shrink-0 text-[var(--text-muted-on-dark)] ${
            isLarge ? "h-5 w-5 mr-[var(--space-3)]" : "h-4 w-4 mr-[var(--space-2)]"
          }`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-label={placeholder}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={`w-full min-w-0 bg-transparent text-[var(--text-on-dark)] placeholder:text-[var(--text-muted-on-dark)] focus:outline-none ${
            isLarge ? "text-base" : "text-small"
          }`}
        />

        {isLarge && (
          <Button
            type="submit"
            variant="primary"
            className="shrink-0 h-[48px] px-[var(--space-6)] ml-[var(--space-2)]"
          >
            <span className="hidden sm:inline">{fr.home.searchButton}</span>
            <ArrowRight className="h-5 w-5 sm:hidden" aria-label={fr.home.searchButton} />
          </Button>
        )}
      </form>

      {/* Liste déroulante de suggestions */}
      {isOpen && query.trim().length >= 2 && (
        <div
          role="listbox"
          aria-label="Suggestions d’enseignants"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-[var(--radius-lg)] bg-[var(--black-2)] border border-[var(--line)] shadow-dark overflow-hidden"
        >
          {isLoading ? (
            <div className="p-[var(--space-4)] text-small text-[var(--text-muted-on-dark)]">
              {fr.common.loading}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="p-[var(--space-4)] flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-3)]">
              <span className="text-small text-[var(--text-muted-on-dark)]">
                {fr.search.noResult}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsOpen(false);
                  router.push(
                    `/enseignants/nouveau?nom=${encodeURIComponent(query.trim())}`
                  );
                }}
                className="gap-[var(--space-2)]"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{fr.teachers.addTeacherButton}</span>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {suggestions.map((teacher, idx) => {
                const instName =
                  teacher.institutions[0]?.name || "Établissement non renseigné";
                const isActive = idx === activeIndex;

                return (
                  <li key={teacher.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setIsOpen(false);
                        router.push(`/enseignants/${teacher.id}`);
                      }}
                      className={`w-full text-left px-[var(--space-4)] py-[var(--space-3)] flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-2)] transition-colors ${
                        isActive ? "bg-[var(--black-3)]" : "hover:bg-[var(--black-3)]"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-[var(--space-2)] flex-wrap">
                          <span className="font-semibold text-[var(--text-on-dark)] break-words-custom">
                            {teacher.full_name}
                          </span>
                          {teacher.status === "verified" && (
                            <Badge type="verified_teacher" />
                          )}
                        </div>
                        <p className="text-small text-[var(--text-muted-on-dark)] break-words-custom mt-0.5">
                          {instName}
                        </p>
                      </div>

                      <div className="flex items-center gap-[var(--space-2)] shrink-0">
                        <StarRating rating={teacher.averageRating} size="sm" />
                        <span className="text-small font-semibold tabular-nums text-[var(--text-on-dark)]">
                          {teacher.averageRating.toFixed(1)}
                        </span>
                        <span className="text-small text-[var(--text-muted-on-dark)] tabular-nums">
                          ({teacher.totalReviews})
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
