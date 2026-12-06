import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TeacherWithDetails } from "@/lib/data/teachers";
import { StarRating } from "@/components/ui/rating";
import { Badge } from "@/components/ui/badge";

export interface TeacherRankRowProps {
  teacher: TeacherWithDetails;
  rank?: number;
  movement?: "up" | "down" | "equal";
}

export function TeacherRankRow({ teacher, rank, movement = "equal" }: TeacherRankRowProps) {
  const mainInst = teacher.institutions[0];
  const instLabel = mainInst
    ? `${mainInst.name}${mainInst.country ? ` · ${mainInst.country}` : ""}`
    : "Établissement non renseigné";
  const isTop3 = typeof rank === "number" && rank >= 1 && rank <= 3;

  const renderMovement = () => {
    if (movement === "up") {
      return <span className="text-xs font-bold text-[var(--green)]">▲</span>;
    }
    if (movement === "down") {
      return <span className="text-xs font-bold text-red-400">▼</span>;
    }
    return <span className="text-xs font-semibold text-[var(--text-muted-on-dark)]">=</span>;
  };

  return (
    <Link
      href={`/enseignants/${teacher.id}`}
      className="group block rounded-[var(--radius-lg)] bg-[var(--black-2)] border border-[var(--line)] hover:bg-[var(--black-3)] hover:border-[rgba(142,240,176,0.4)] transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] px-[var(--space-4)] sm:px-[var(--space-6)] py-[var(--space-3.5)]"
    >
      {/* Desktop layout : rang, mouvement (▲ ▼ =), nom + école en sous-ligne, note (étoiles + chiffre) et avis en petit, badge */}
      <div className="hidden md:flex items-center gap-[var(--space-4)]">
        {typeof rank === "number" && (
          <div className="w-[64px] shrink-0 flex items-center gap-2">
            <span
              className={`font-display font-bold tabular-nums flex items-center justify-center ${
                isTop3
                  ? "w-8 h-8 rounded-full bg-[var(--green)] text-[var(--on-green)] text-base"
                  : "text-lg text-[var(--white)]"
              }`}
            >
              {rank}
            </span>
            <div className="w-4 flex justify-center">{renderMovement()}</div>
          </div>
        )}

        <div className="flex-1 min-w-0 pr-2">
          <p className="font-display font-semibold text-base text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors break-words-custom">
            {teacher.full_name}
          </p>
          <p className="text-xs text-[var(--text-muted-on-dark)] truncate">
            {instLabel}
          </p>
        </div>

        <div className="flex items-center gap-[var(--space-2)] shrink-0">
          <StarRating rating={teacher.averageRating} size="sm" />
          <span className="font-semibold text-small tabular-nums text-[var(--text-on-dark)]">
            {teacher.averageRating > 0 ? teacher.averageRating.toFixed(1) : "—"}
          </span>
          <span className="text-xs text-[var(--text-muted-on-dark)] tabular-nums pl-1">
            ({teacher.totalReviews})
          </span>
        </div>

        <div className="w-36 flex justify-end shrink-0">
          {teacher.status === "verified" ? (
            <Badge type="verified_teacher" />
          ) : (
            <Badge type="unverified" />
          )}
        </div>

        <ArrowRight
          className="h-4 w-4 text-[var(--text-muted-on-dark)] group-hover:text-[var(--green)] group-hover:translate-x-1 transition-all duration-[var(--dur-fast)] shrink-0"
          aria-hidden="true"
        />
      </div>

      {/* Mobile layout : cartes à deux lignes (L1: rang et nom ; L2: école, note et badge) */}
      <div className="flex md:hidden flex-col gap-1.5">
        {/* Ligne 1 : Rang, mouvement et nom */}
        <div className="flex items-center gap-2 min-w-0">
          {typeof rank === "number" && (
            <span
              className={`font-display font-bold tabular-nums shrink-0 flex items-center justify-center ${
                isTop3
                  ? "w-6 h-6 rounded-full bg-[var(--green)] text-[var(--on-green)] text-xs"
                  : "text-small text-[var(--white)] w-5"
              }`}
            >
              {rank}
            </span>
          )}
          {renderMovement()}
          <span className="font-display font-semibold text-small text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors truncate">
            {teacher.full_name}
          </span>
        </div>

        {/* Ligne 2 : École, note et badge */}
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted-on-dark)] pt-0.5">
          <span className="truncate flex-1">{instLabel}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[var(--text-on-dark)] font-medium tabular-nums">
              ★ {teacher.averageRating > 0 ? teacher.averageRating.toFixed(1) : "—"}
            </span>
            <span>({teacher.totalReviews})</span>
            {teacher.status === "verified" && <Badge type="verified_teacher" />}
          </div>
        </div>
      </div>
    </Link>
  );
}
