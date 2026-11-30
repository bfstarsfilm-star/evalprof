import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TeacherWithDetails } from "@/lib/data/teachers";
import { StarRating } from "@/components/ui/rating";
import { Badge } from "@/components/ui/badge";

export interface TeacherRankRowProps {
  teacher: TeacherWithDetails;
  rank?: number;
}

export function TeacherRankRow({ teacher, rank }: TeacherRankRowProps) {
  const mainInst = teacher.institutions[0];
  const instLabel = mainInst
    ? `${mainInst.name}${mainInst.country ? ` · ${mainInst.country}` : ""}`
    : "Établissement non renseigné";
  const isTop3 = typeof rank === "number" && rank >= 1 && rank <= 3;

  return (
    <Link
      href={`/enseignants/${teacher.id}`}
      className="group block rounded-[var(--radius-lg)] bg-[var(--black-2)] border border-[var(--line)] hover:bg-[var(--black-3)] hover:border-[rgba(142,240,176,0.4)] transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] px-[var(--space-4)] sm:px-[var(--space-6)] py-[var(--space-4)]"
    >
      {/* Desktop layout */}
      <div className="hidden md:flex items-center gap-[var(--space-4)]">
        {typeof rank === "number" && (
          <div className="w-[56px] shrink-0 flex items-center justify-center">
            <span
              className={`font-display font-bold tabular-nums flex items-center justify-center ${
                isTop3
                  ? "w-10 h-10 rounded-full bg-[var(--green)] text-[var(--on-green)] text-lg"
                  : "text-xl text-[var(--white)]"
              }`}
            >
              {rank}
            </span>
          </div>
        )}

        <div className="flex-1 min-w-0 pr-2">
          <p className="font-display font-semibold text-lg text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors break-words-custom">
            {teacher.full_name}
          </p>
          <p className="text-small text-[var(--text-muted-on-dark)] break-words-custom">
            {instLabel}
          </p>
          {teacher.courses && teacher.courses.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {teacher.courses.map((course) => (
                <span
                  key={course.id}
                  className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[0.75rem] font-medium bg-[var(--black-3)] text-[var(--text-muted-on-dark)] border border-[var(--line)]"
                >
                  {course.code ? `${course.code} · ` : ""}
                  {course.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-[var(--space-3)] shrink-0">
          <StarRating rating={teacher.averageRating} size="sm" />
          <span className="font-semibold tabular-nums text-[var(--text-on-dark)] w-8 text-right">
            {teacher.totalReviews > 0 ? teacher.averageRating.toFixed(1) : "—"}
          </span>
        </div>

        <div className="w-24 text-right text-small text-[var(--text-muted-on-dark)] tabular-nums shrink-0">
          {teacher.totalReviews} avis
        </div>

        <div className="w-40 flex justify-end shrink-0">
          {teacher.status === "verified" ? (
            <Badge type="verified_teacher" />
          ) : (
            <Badge type="unverified" />
          )}
        </div>

        <ArrowRight
          className="h-5 w-5 text-[var(--text-muted-on-dark)] group-hover:text-[var(--green)] group-hover:translate-x-1 transition-all duration-[var(--dur-fast)] shrink-0"
          aria-hidden="true"
        />
      </div>

      {/* Mobile layout (responsive stack) */}
      <div className="flex md:hidden flex-col gap-[var(--space-2)]">
        <div className="flex items-start justify-between gap-[var(--space-3)]">
          <div className="flex items-start gap-[var(--space-3)] min-w-0 flex-1">
            {typeof rank === "number" && (
              <span
                className={`font-display font-bold tabular-nums shrink-0 mt-0.5 flex items-center justify-center ${
                  isTop3
                    ? "w-7 h-7 rounded-full bg-[var(--green)] text-[var(--on-green)] text-small"
                    : "w-6 text-base text-[var(--white)]"
                }`}
              >
                {rank}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <span className="font-display font-semibold text-base text-[var(--text-on-dark)] group-hover:text-[var(--green)] transition-colors break-words-custom block">
                {teacher.full_name}
              </span>
              <p className="text-[0.8125rem] text-[var(--text-muted-on-dark)] break-words-custom mt-0.5">
                {instLabel}
              </p>
              {teacher.courses && teacher.courses.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {teacher.courses.map((course) => (
                    <span
                      key={course.id}
                      className="inline-flex items-center px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[0.6875rem] font-medium bg-[var(--black-3)] text-[var(--text-muted-on-dark)] border border-[var(--line)]"
                    >
                      {course.code ? `${course.code} · ` : ""}
                      {course.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-1.5">
              <StarRating rating={teacher.averageRating} size="sm" />
              <span className="font-semibold text-small tabular-nums text-[var(--text-on-dark)]">
                {teacher.totalReviews > 0 ? teacher.averageRating.toFixed(1) : "—"}
              </span>
            </div>
            <span className="text-[0.75rem] text-[var(--text-muted-on-dark)] tabular-nums">
              {teacher.totalReviews} avis
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-[var(--space-2)] border-t border-[var(--line)]">
          <div>
            {teacher.status === "verified" ? (
              <Badge type="verified_teacher" />
            ) : (
              <Badge type="unverified" />
            )}
          </div>
          <span className="text-[0.75rem] font-medium text-[var(--green)] inline-flex items-center gap-1">
            Voir la fiche <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}
