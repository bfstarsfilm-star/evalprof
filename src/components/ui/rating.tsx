"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number; // 0 to 5
  size?: "sm" | "md" | "lg";
  tone?: "dark" | "light";
  interactive?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
  name?: string;
}

export function StarRating({
  rating,
  size = "md",
  tone = "dark",
  interactive = false,
  onChange,
  className = "",
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  // 18px en affichage, 32px en saisie (avec cible tactile 44px)
  const sizeClasses = {
    sm: "w-4 h-4",
    md: interactive ? "w-8 h-8" : "w-[18px] h-[18px]",
    lg: "w-8 h-8",
  };

  const currentRating = hoverRating !== null ? hoverRating : rating;

  const filledColor =
    tone === "light"
      ? "fill-[var(--black)] text-[var(--black)]"
      : "fill-[var(--green)] text-[var(--green)]";

  const emptyColor =
    tone === "light"
      ? "fill-transparent text-[var(--line-light)]"
      : "fill-transparent text-[var(--line)]";

  const handleKeyDown = (e: React.KeyboardEvent, starValue: number) => {
    if (!interactive || !onChange) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange(starValue);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, starValue + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, starValue - 1));
    }
  };

  return (
    <div
      role={interactive ? "radiogroup" : "img"}
      aria-label={interactive ? "Note sur 5 étoiles" : `Note : ${rating.toFixed(1)} sur 5`}
      className={`inline-flex items-center gap-[2px] ${className}`}
    >
      {[1, 2, 3, 4, 5].map((starValue) => {
        const isFilled = starValue <= Math.round(currentRating);

        if (interactive) {
          return (
            <button
              key={starValue}
              type="button"
              role="radio"
              aria-checked={starValue === rating}
              aria-label={`${starValue} étoile${starValue > 1 ? "s" : ""} sur 5`}
              tabIndex={starValue === Math.max(1, rating) ? 0 : -1}
              onMouseEnter={() => setHoverRating(starValue)}
              onMouseLeave={() => setHoverRating(null)}
              onClick={() => onChange?.(starValue)}
              onKeyDown={(e) => handleKeyDown(e, starValue)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 rounded-[var(--radius-sm)] transition-transform active:scale-95"
            >
              <Star
                className={`${sizeClasses[size]} transition-colors duration-[var(--dur-fast)] ${
                  isFilled ? filledColor : emptyColor
                }`}
                aria-hidden="true"
              />
            </button>
          );
        }

        return (
          <Star
            key={starValue}
            className={`${sizeClasses[size]} ${isFilled ? filledColor : emptyColor}`}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}

interface RatingDistributionProps {
  distribution: { [star: number]: number };
  totalReviews: number;
}

export function RatingDistribution({
  distribution,
  totalReviews,
}: RatingDistributionProps) {
  return (
    <div className="flex flex-col gap-[var(--space-2)] w-full max-w-sm">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = distribution[star] || 0;
        const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;

        return (
          <div key={star} className="flex items-center gap-[var(--space-3)] text-small">
            <span className="w-12 text-[var(--text-muted-on-dark)] font-medium tabular-nums flex items-center gap-1 shrink-0">
              {star}{" "}
              <Star className="w-3.5 h-3.5 fill-[var(--green)] text-[var(--green)]" />
            </span>
            <div className="flex-1 h-2.5 bg-[var(--black-3)] rounded-[var(--radius-full)] overflow-hidden">
              <div
                className="h-full bg-[var(--green)] rounded-[var(--radius-full)] transition-all duration-[var(--dur-base)] ease-[var(--ease-out)]"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="w-8 text-right text-[var(--text-muted-on-dark)] tabular-nums shrink-0">
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
