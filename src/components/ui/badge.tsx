import React from "react";
import { ShieldCheck, UserCheck, ShieldAlert, CheckCircle2 } from "lucide-react";
import { fr } from "@/content/fr";

export type BadgeType =
  | "verified_review"
  | "verified_student"
  | "unverified"
  | "verified_teacher";

interface BadgeProps {
  type: BadgeType;
  label?: string;
  className?: string;
}

export function Badge({ type, label: customLabel, className = "" }: BadgeProps) {
  let label = customLabel || "";
  let containerStyles = "";
  let Icon = ShieldCheck;

  switch (type) {
    case "verified_review":
      if (!label) label = fr.badges.verifiedReview;
      containerStyles = "bg-[var(--green)] text-[var(--on-green)]";
      Icon = ShieldCheck;
      break;
    case "verified_student":
      if (!label) label = fr.badges.verifiedStudent;
      containerStyles =
        "bg-transparent border border-[var(--green)] text-[var(--green)]";
      Icon = UserCheck;
      break;
    case "unverified":
      if (!label) label = fr.badges.unverified;
      containerStyles =
        "bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-muted-on-dark)]";
      Icon = ShieldAlert;
      break;
    case "verified_teacher":
      if (!label) label = fr.badges.verifiedTeacher;
      containerStyles = "bg-[var(--green)] text-[var(--on-green)]";
      Icon = CheckCircle2;
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-[var(--space-1)] px-[var(--space-3)] py-[var(--space-1)] rounded-[var(--radius-full)] text-[0.8125rem] font-semibold select-none whitespace-nowrap ${containerStyles} ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
