"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleButton } from "@/components/ui/google-button";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import {
  TeacherWithDetails,
  addCourseToTeacher,
  saveReview,
  deleteReview,
} from "@/lib/data/teachers";
import { trackEvent } from "@/lib/data/events";
import { fr } from "@/content/fr";
import { Star, ShieldCheck, Check, Eye, EyeOff, Trash2 } from "lucide-react";

type FlowStep = "note" | "cours" | "commentaire" | "compte";

interface ReviewDraft {
  rating: number;
  courseId: string;
  isOtherCourse: boolean;
  customCourseName: string;
  comment: string;
  step: FlowStep;
  pendingAutoPublish?: boolean;
}

interface FirstReviewSheetProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: TeacherWithDetails;
  existingReview?: {
    id: string;
    rating: number;
    course_id: string;
    comment: string;
  } | null;
  onPublished: (info: {
    rating: number;
    comment: string;
    courseId: string;
    isUpdate: boolean;
  }) => void;
  onDeleted?: () => void;
}

export function FirstReviewSheet({
  isOpen,
  onClose,
  teacher,
  existingReview,
  onPublished,
  onDeleted,
}: FirstReviewSheetProps) {
  const { user, profile, signUp, signIn, signInWithGoogle } = useAuth();
  const { error: toastError, info: toastInfo } = useToast();

  const draftKey = `evalprof:brouillon:${teacher.id}`;
  const hasSingleCourse = teacher.courses.length === 1;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const autoPublishedRef = useRef(false);
  const publishedSuccessfullyRef = useRef(false);

  const [step, setStep] = useState<FlowStep>("note");
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [courseId, setCourseId] = useState<string>(
    hasSingleCourse ? teacher.courses[0].id : ""
  );
  const [isOtherCourse, setIsOtherCourse] = useState<boolean>(
    teacher.courses.length === 0
  );
  const [customCourseName, setCustomCourseName] = useState<string>("");
  const [comment, setComment] = useState<string>("");

  // Étape compte (si non connecté)
  const [authMode, setAuthMode] = useState<"signup" | "login">("signup");
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const primaryInstitution = teacher.institutions[0];
  const institutionName = primaryInstitution?.name || "ton établissement";

  // Lecture sécurisée du brouillon au montage
  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setCourseId(existingReview.course_id);
      setIsOtherCourse(false);
      setComment(existingReview.comment);
      return;
    }

    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ReviewDraft>;
        if (typeof parsed.rating === "number") setRating(parsed.rating);
        if (typeof parsed.courseId === "string") setCourseId(parsed.courseId);
        if (typeof parsed.isOtherCourse === "boolean") {
          setIsOtherCourse(parsed.isOtherCourse);
        }
        if (typeof parsed.customCourseName === "string") {
          setCustomCourseName(parsed.customCourseName);
        }
        if (typeof parsed.comment === "string") setComment(parsed.comment);
        if (parsed.step) setStep(parsed.step);
      } else if (hasSingleCourse) {
        setCourseId(teacher.courses[0].id);
      }
    } catch {
      // Stockage indisponible ou corrompu : rendu propre sans bloquer
    }
  }, [draftKey, existingReview, hasSingleCourse, teacher.courses]);

  const persistDraft = (overrides?: Partial<ReviewDraft>) => {
    if (existingReview) return;
    try {
      const data: ReviewDraft = {
        rating,
        courseId,
        isOtherCourse,
        customCourseName,
        comment,
        step,
        ...overrides,
      };
      localStorage.setItem(draftKey, JSON.stringify(data));
    } catch {
      // Ignorer si quota ou navigation privée bloque localStorage
    }
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // Ignorer
    }
  };

  // Suivi d'étape à l'ouverture / changement
  useEffect(() => {
    if (!isOpen) return;
    publishedSuccessfullyRef.current = false;
    if (step === "note") {
      trackEvent("avis_etape_note", { teacherId: teacher.id });
    } else if (step === "cours") {
      trackEvent("avis_etape_cours", { teacherId: teacher.id });
    } else if (step === "commentaire") {
      trackEvent("avis_etape_commentaire", { teacherId: teacher.id });
    }
  }, [isOpen, step, teacher.id]);

  // Publication réelle de l'avis (une fois authentifié)
  const executePublish = async (authorId: string, role: "student" | "teacher" | "admin") => {
    if (role === "teacher") {
      toastError(fr.teachers.teacherCannotReviewNotice);
      return false;
    }

    let finalCourseId = courseId;
    if (isOtherCourse) {
      if (!customCourseName.trim()) {
        toastError("Indique le nom du cours suivi.");
        return false;
      }
      if (!primaryInstitution) {
        toastError("Impossible d'associer ce cours à un établissement.");
        return false;
      }
      const created = await addCourseToTeacher({
        teacherId: teacher.id,
        institutionId: primaryInstitution.id,
        courseName: customCourseName.trim(),
        creatorId: authorId,
      });
      finalCourseId = created.id;
      setCourseId(created.id);
      setIsOtherCourse(false);
    }

    if (!finalCourseId) {
      toastError("Choisis un cours pour publier ton avis.");
      return false;
    }

    const res = await saveReview({
      teacherId: teacher.id,
      courseId: finalCourseId,
      authorId,
      rating,
      comment: comment.trim(),
      userRole: role,
    });

    if (res.error || !res.review) {
      toastError(res.error || "Impossible d'enregistrer ton avis pour le moment.");
      return false;
    }

    publishedSuccessfullyRef.current = true;
    clearDraft();
    trackEvent("avis_publie", {
      teacherId: teacher.id,
      courseId: finalCourseId,
      rating,
    });
    onPublished({
      rating,
      comment: comment.trim(),
      courseId: finalCourseId,
      isUpdate: Boolean(existingReview),
    });
    return true;
  };

  // Publication automatique si retour après connexion/confirmation avec brouillon en attente
  useEffect(() => {
    if (!user || !profile || autoPublishedRef.current) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<ReviewDraft>;
      if (
        parsed.pendingAutoPublish &&
        typeof parsed.rating === "number" &&
        parsed.rating >= 1 &&
        typeof parsed.comment === "string" &&
        parsed.comment.trim().length >= 20
      ) {
        autoPublishedRef.current = true;
        setIsSubmitting(true);
        void executePublish(user.id, profile.role).finally(() => {
          setIsSubmitting(false);
        });
      }
    } catch {
      // Ignorer
    }
  }, [user, profile, draftKey]);

  const handleClose = () => {
    if (!publishedSuccessfullyRef.current && isOpen) {
      trackEvent("avis_abandon", { teacherId: teacher.id, step });
    }
    onClose();
  };

  const goToNextAfterNote = (chosenRating?: number) => {
    const activeRating = chosenRating ?? rating;
    if (activeRating < 1 || activeRating > 5) {
      toastError("Choisis une note entre 1 et 5 étoiles.");
      return;
    }
    const nextStep: FlowStep = hasSingleCourse ? "commentaire" : "cours";
    if (hasSingleCourse && teacher.courses[0]) {
      setCourseId(teacher.courses[0].id);
      setIsOtherCourse(false);
    }
    setStep(nextStep);
    persistDraft({ rating: activeRating, step: nextStep });
  };

  const handleSelectStar = (val: number) => {
    setRating(val);
    persistDraft({ rating: val });
    // Passage à l'étape suivante dès le toucher d'une étoile
    goToNextAfterNote(val);
  };

  const handleNextFromCourse = () => {
    if (isOtherCourse) {
      if (!customCourseName.trim()) {
        toastError("Écris le nom du cours pour continuer.");
        return;
      }
    } else if (!courseId) {
      toastError("Sélectionne un cours dans la liste.");
      return;
    }
    setStep("commentaire");
    persistDraft({ step: "commentaire" });
  };

  const handleInsertStarter = (starter: string) => {
    const prefix = comment.trim().length > 0 && !comment.endsWith("\n") ? "\n" : "";
    const updated = `${comment}${prefix}${starter}`;
    setComment(updated);
    persistDraft({ comment: updated });
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const len = updated.length;
        textareaRef.current.setSelectionRange(len, len);
      }
    }, 0);
  };

  const handlePublishOrContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (rating < 1 || rating > 5) {
      setStep("note");
      toastError("Choisis d'abord une note.");
      return;
    }
    if (trimmed.length < 20) {
      toastError(`Il manque encore ${20 - trimmed.length} caractères pour publier.`);
      return;
    }
    if (trimmed.length > 1000) {
      toastError("Ton commentaire dépasse 1000 caractères.");
      return;
    }

    if (!user) {
      setStep("compte");
      persistDraft({ step: "compte", comment: comment });
      return;
    }

    setIsSubmitting(true);
    try {
      await executePublish(user.id, profile?.role || "student");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authMode === "signup") {
      if (!fullName.trim()) {
        setAuthError(fr.auth.fullNameRequiredError);
        return;
      }
      if (!email.trim() || !email.includes("@")) {
        setAuthError(fr.auth.emailInvalidError);
        return;
      }
      if (password.length < 8) {
        setAuthError(fr.auth.passwordMinLengthError);
        return;
      }
      if (!acceptedTerms) {
        setAuthError("Accepte les conditions et la politique de confidentialité pour continuer.");
        return;
      }

      setIsSubmitting(true);
      persistDraft({ pendingAutoPublish: true, step: "compte" });

      try {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role: "student",
          country: "Burkina Faso",
        });

        if (res.error) {
          setAuthError(res.error);
          setIsSubmitting(false);
          return;
        }

        trackEvent("avis_compte_cree", { teacherId: teacher.id });

        // Si une session active est disponible tout de suite, le useEffect publiera l'avis ;
        // sinon (confirmation e-mail requise), afficher le message dédié sans perdre le brouillon.
        setTimeout(() => {
          if (!publishedSuccessfullyRef.current) {
            setNeedsEmailConfirm(true);
            setIsSubmitting(false);
          }
        }, 700);
      } catch (err: any) {
        setAuthError(err?.message || "Impossible de créer ton compte pour le moment.");
        setIsSubmitting(false);
      }
      return;
    }

    // Mode connexion dans la feuille
    if (!email.trim() || !email.includes("@")) {
      setAuthError(fr.auth.emailInvalidError);
      return;
    }
    if (password.length < 8) {
      setAuthError(fr.auth.passwordMinLengthError);
      return;
    }

    setIsSubmitting(true);
    persistDraft({ pendingAutoPublish: true, step: "compte" });

    try {
      const res = await signIn(email.trim(), password);
      if (res.error) {
        setAuthError(res.error);
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setAuthError(err?.message || "Connexion impossible pour le moment.");
      setIsSubmitting(false);
    }
  };

  const handleGoogleInSheet = async () => {
    setAuthError(null);
    persistDraft({ pendingAutoPublish: true, step: "compte" });
    setIsSubmitting(true);
    const res = await signInWithGoogle({
      role: "student",
      nextUrl: `/enseignants/${teacher.id}?avis=1`,
    });
    if (res.error) {
      setAuthError(res.error);
      setIsSubmitting(false);
    }
  };

  const handleDeleteExisting = async () => {
    if (!existingReview || !user) return;
    setIsSubmitting(true);
    const res = await deleteReview({ reviewId: existingReview.id, authorId: user.id });
    setIsSubmitting(false);
    if (res.success) {
      toastInfo("Ton avis a été supprimé.");
      onDeleted?.();
      onClose();
    } else {
      toastError(res.error || "Impossible de supprimer cet avis.");
    }
  };

  const stepHeader =
    step === "note"
      ? fr.reviewFlow.step1Label
      : step === "cours"
        ? fr.reviewFlow.step2Label
        : step === "commentaire"
          ? fr.reviewFlow.step3Label
          : fr.reviewFlow.stepAccountLabel;

  const trimmedLen = comment.trim().length;
  const remainingChars = Math.max(0, 20 - trimmedLen);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={handleClose}
      title={existingReview ? "Modifier ton avis" : `Noter ${teacher.full_name}`}
    >
      <div className="flex flex-col gap-[var(--space-5)]">
        {/* Bandeau non connecté */}
        {!user && (
          <div className="rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-3)] px-[var(--space-3)] py-[var(--space-2)] text-xs text-[var(--text-on-dark)]">
            {fr.reviewFlow.guestBanner}
          </div>
        )}

        {/* Indicateur d'étape */}
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-[var(--space-2)]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--green)]">
            {stepHeader}
          </span>
          {step !== "note" && !needsEmailConfirm && (
            <button
              type="button"
              onClick={() => {
                if (step === "compte") setStep("commentaire");
                else if (step === "commentaire")
                  setStep(hasSingleCourse ? "note" : "cours");
                else if (step === "cours") setStep("note");
              }}
              className="text-xs text-[var(--text-muted-on-dark)] hover:text-[var(--white)] underline underline-offset-4"
            >
              {fr.reviewFlow.backButton}
            </button>
          )}
        </div>

        {/* ÉTAPE 1 : LA NOTE */}
        {step === "note" && (
          <div className="flex flex-col gap-[var(--space-5)]">
            <p className="text-base font-medium text-[var(--text-on-dark)]">
              {fr.reviewFlow.ratingPrompt}
            </p>

            <div
              className="flex items-center justify-between gap-2 py-[var(--space-2)]"
              role="radiogroup"
              aria-label="Note de 1 à 5 étoiles"
            >
              {[1, 2, 3, 4, 5].map((starValue) => {
                const active = (hoverRating || rating) >= starValue;
                return (
                  <button
                    key={starValue}
                    type="button"
                    role="radio"
                    aria-checked={rating === starValue}
                    aria-label={`${starValue} sur 5`}
                    onClick={() => handleSelectStar(starValue)}
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(0)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight" && starValue < 5) {
                        setRating(starValue + 1);
                      } else if (e.key === "ArrowLeft" && starValue > 1) {
                        setRating(starValue - 1);
                      }
                    }}
                    className={`min-w-[48px] min-h-[48px] flex-1 flex flex-col items-center justify-center rounded-[var(--radius-md)] border transition-colors ${
                      active
                        ? "border-[var(--green)] bg-[var(--black-3)] text-[var(--green)]"
                        : "border-[var(--line)] bg-[var(--black-2)] text-[var(--text-muted-on-dark)] hover:border-[var(--green)]"
                    }`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        active ? "fill-[var(--green)] text-[var(--green)]" : ""
                      }`}
                    />
                    <span className="text-[11px] font-semibold mt-1">{starValue}</span>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="primary"
              onClick={() => goToNextAfterNote()}
              className="w-full"
            >
              {fr.reviewFlow.nextButton}
            </Button>
          </div>
        )}

        {/* ÉTAPE 2 : LE COURS */}
        {step === "cours" && (
          <div className="flex flex-col gap-[var(--space-4)]">
            <p className="text-base font-medium text-[var(--text-on-dark)]">
              {fr.reviewFlow.coursePrompt}
            </p>

            <div className="flex flex-col gap-[var(--space-2)]">
              {teacher.courses.map((course) => {
                const selected = !isOtherCourse && courseId === course.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setIsOtherCourse(false);
                      setCourseId(course.id);
                      persistDraft({ isOtherCourse: false, courseId: course.id });
                    }}
                    className={`w-full text-left px-[var(--space-3)] py-[var(--space-3)] rounded-[var(--radius-md)] border transition-colors flex items-center justify-between gap-2 ${
                      selected
                        ? "border-[var(--green)] bg-[var(--black-3)] text-[var(--text-on-dark)]"
                        : "border-[var(--line)] bg-[var(--black-2)] text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-small font-semibold text-[var(--text-on-dark)]">
                        {course.name}
                      </span>
                      {course.code && (
                        <span className="text-xs text-[var(--text-muted-on-dark)]">
                          {course.code}
                        </span>
                      )}
                    </div>
                    {selected && <Check className="h-4 w-4 text-[var(--green)] shrink-0" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setIsOtherCourse(true);
                  setCourseId("");
                  persistDraft({ isOtherCourse: true, courseId: "" });
                }}
                className={`w-full text-left px-[var(--space-3)] py-[var(--space-3)] rounded-[var(--radius-md)] border transition-colors text-small font-medium ${
                  isOtherCourse
                    ? "border-[var(--green)] bg-[var(--black-3)] text-[var(--green)]"
                    : "border-[var(--line)] bg-[var(--black-2)] text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
                }`}
              >
                {fr.reviewFlow.courseOtherOption}
              </button>
            </div>

            {isOtherCourse && (
              <Input
                label="Nom du cours"
                value={customCourseName}
                onChange={(e) => {
                  setCustomCourseName(e.target.value);
                  persistDraft({ customCourseName: e.target.value });
                }}
                placeholder={fr.reviewFlow.courseOtherPlaceholder}
                required
              />
            )}

            <Button
              type="button"
              variant="primary"
              onClick={handleNextFromCourse}
              className="w-full"
            >
              {fr.reviewFlow.nextButton}
            </Button>
          </div>
        )}

        {/* ÉTAPE 3 : LE COMMENTAIRE */}
        {step === "commentaire" && (
          <form onSubmit={handlePublishOrContinue} className="flex flex-col gap-[var(--space-4)]">
            <p className="text-xs text-[var(--text-muted-on-dark)]">
              {fr.reviewFlow.meaningSentence}
            </p>

            {/* Trois puces facultatives */}
            <div className="flex flex-wrap gap-2">
              {fr.reviewFlow.starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => handleInsertStarter(starter)}
                  className="text-xs px-2.5 py-1.5 rounded-[var(--radius-full)] border border-[var(--line)] bg-[var(--black-3)] text-[var(--text-on-dark)] hover:border-[var(--green)] transition-colors text-left"
                >
                  + {starter.trim()}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-[var(--space-2)]">
              <label
                htmlFor="review-comment-input"
                className="text-small font-medium text-[var(--text-on-dark)]"
              >
                {fr.reviewFlow.commentLabel}
              </label>
              <textarea
                ref={textareaRef}
                id="review-comment-input"
                rows={4}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  persistDraft({ comment: e.target.value });
                }}
                placeholder="Ex. : Ses exemples en TD rendent le cours clair dès la première séance..."
                className="w-full rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-2)] p-[var(--space-3)] text-small text-[var(--text-on-dark)] focus:outline-none focus:border-[var(--green)]"
              />
              <p className="text-xs text-[var(--text-muted-on-dark)]">
                {fr.reviewFlow.commentHelper}
              </p>
              <div className="flex items-center justify-between text-xs">
                <span
                  className={
                    trimmedLen >= 20
                      ? "text-[var(--green)] font-semibold"
                      : "text-[var(--text-muted-on-dark)]"
                  }
                >
                  {trimmedLen >= 20
                    ? fr.reviewFlow.charReady
                    : `Encore ${remainingChars} caractères`}
                </span>
                <span className="text-[var(--text-muted-on-dark)]">
                  {trimmedLen}/1000
                </span>
              </div>
            </div>

            {/* Rassurance anonymat + réversibilité */}
            <div className="rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-3)] p-[var(--space-3)] flex flex-col gap-1.5 text-xs text-[var(--text-muted-on-dark)]">
              <p className="text-[var(--text-on-dark)] flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--green)] shrink-0 mt-0.5" />
                <span>
                  {fr.reviewFlow.anonymityNoticePrefix}
                  {institutionName}
                  {fr.reviewFlow.anonymityNoticeSuffix}
                </span>
              </p>
              <p className="pl-6">{fr.reviewFlow.reversibilityNotice}</p>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className="w-full"
            >
              {user ? fr.reviewFlow.publishButton : fr.reviewFlow.nextButton}
            </Button>

            {existingReview && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDeleteExisting}
                isLoading={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-1.5 text-[var(--error)] hover:text-[var(--error)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Supprimer mon avis</span>
              </Button>
            )}
          </form>
        )}

        {/* ÉTAPE 4 : COMPTE MINIMAL (UNIQUEMENT SI NON CONNECTÉ) */}
        {step === "compte" && !user && (
          <div className="flex flex-col gap-[var(--space-4)]">
            {needsEmailConfirm ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--green)] bg-[var(--black-3)] p-[var(--space-4)] text-small text-[var(--text-on-dark)] flex flex-col gap-2">
                <p className="font-semibold text-[var(--green)]">
                  Compte créé, confirme ton adresse
                </p>
                <p>{fr.reviewFlow.checkEmailNotice}</p>
              </div>
            ) : (
              <>
                <GoogleButton
                  text={
                    authMode === "signup"
                      ? "Continuer avec Google"
                      : "Se connecter avec Google"
                  }
                  onClick={handleGoogleInSheet}
                  isLoading={isSubmitting}
                />

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[var(--line)]" />
                  <span className="mx-3 text-xs text-[var(--text-muted-on-dark)]">
                    ou par e-mail
                  </span>
                  <div className="flex-grow border-t border-[var(--line)]" />
                </div>

                {authError && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--error)] bg-[var(--error-bg)] p-[var(--space-3)] text-xs text-[var(--error)]">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAccountSubmit} className="flex flex-col gap-[var(--space-3)]">
                  {authMode === "signup" && (
                    <div className="flex flex-col gap-1">
                      <Input
                        label={fr.reviewFlow.nameLabel}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex. : Aminata"
                        required
                      />
                      <span className="text-xs text-[var(--text-muted-on-dark)]">
                        {fr.reviewFlow.nameHint}
                      </span>
                    </div>
                  )}

                  <Input
                    label={fr.auth.emailLabel}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={fr.auth.emailPlaceholder}
                    required
                  />

                  <div className="relative">
                    <Input
                      label={fr.auth.passwordLabel}
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={fr.auth.passwordPlaceholder}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Masquer" : "Afficher"}
                      className="absolute right-3 top-[34px] text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {authMode === "signup" && (
                    <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted-on-dark)] cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 accent-[var(--green)]"
                        required
                      />
                      <span>
                        J’accepte les{" "}
                        <Link
                          href="/mentions-legales"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--text-on-dark)] underline underline-offset-2"
                        >
                          conditions et la politique de confidentialité
                        </Link>
                      </span>
                    </label>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    className="w-full mt-1"
                  >
                    {authMode === "signup"
                      ? fr.reviewFlow.publishButton
                      : "Se connecter et publier"}
                  </Button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthMode(authMode === "signup" ? "login" : "signup");
                    }}
                    className="text-[var(--text-on-dark)] hover:underline underline-offset-4 font-medium"
                  >
                    {authMode === "signup"
                      ? fr.reviewFlow.alreadyAccountLink
                      : fr.reviewFlow.newAccountLink}
                  </button>

                  <Link
                    href="/inscription?role=teacher"
                    className="text-[var(--text-muted-on-dark)] hover:text-[var(--white)] underline underline-offset-4"
                  >
                    {fr.reviewFlow.teacherSwitchLink}
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}
