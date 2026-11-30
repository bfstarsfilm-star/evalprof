"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WarningBanner } from "@/components/ui/warning-banner";
import { StarRating, RatingDistribution } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import {
  getTeacherById,
  getTeacherReviews,
  saveReview,
  deleteReview,
  addCourseToTeacher,
  TeacherWithDetails,
  PublicReviewItem,
} from "@/lib/data/teachers";
import { Course } from "@/types/database";
import { fr } from "@/content/fr";
import {
  School,
  BookOpen,
  ArrowLeft,
  MessageSquare,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Lock,
  Flag,
  Reply,
} from "lucide-react";
import { ComingSoonModal } from "@/components/ui/coming-soon-modal";
import { trackEvent } from "@/lib/data/events";

interface TeacherPageProps {
  params: Promise<{ id: string }>;
}

export default function TeacherDetailPage({ params }: TeacherPageProps) {
  const { id: teacherId } = use(params);
  const { user, profile } = useAuth();
  const { success, error: toastError } = useToast();

  const [teacher, setTeacher] = useState<TeacherWithDetails | null>(null);
  const [reviews, setReviews] = useState<PublicReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [distribution, setDistribution] = useState<{ [star: number]: number }>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState<number>(10);

  // Formulaire d'avis
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [existingUserReviewId, setExistingUserReviewId] = useState<string | null>(null);

  // Ajout d'un nouveau cours non listé
  const [isAddingNewCourse, setIsAddingNewCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");

  const draftKey = `profclass_draft_review_${teacherId}`;

  // Modales Bientôt disponible
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);

  // Suivi de la vue de page
  useEffect(() => {
    trackEvent("page_vue", { page: "fiche_enseignant", teacherId });
  }, [teacherId]);

  // Chargement des données de l'enseignant et des avis
  const loadTeacherAndReviews = async () => {
    const t = await getTeacherById(teacherId);
    setTeacher(t);

    if (t) {
      if (t.courses.length > 0 && !selectedCourseId) {
        setSelectedCourseId(t.courses[0].id);
      }
      const revData = await getTeacherReviews(teacherId, courseFilter);
      setReviews(revData.reviews);
      setAverageRating(revData.averageRating);
      setTotalReviews(revData.totalReviews);
      setDistribution(revData.distribution);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadTeacherAndReviews();
  }, [teacherId, courseFilter]);

  // Restauration du brouillon local de commentaire
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft && !comment) {
        setComment(savedDraft);
      }
    }
  }, [draftKey]);

  // Sauvegarde automatique du brouillon local
  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setComment(val);
    if (typeof window !== "undefined") {
      localStorage.setItem(draftKey, val);
    }
  };

  // Détection si l'étudiant connecté a déjà déposé un avis pour le cours sélectionné
  useEffect(() => {
    if (user && selectedCourseId && reviews.length > 0) {
      const userReview = reviews.find(
        (r) => r.author_id === user.id && r.course_id === selectedCourseId
      );
      if (userReview) {
        setExistingUserReviewId(userReview.id);
        setRating(userReview.rating);
        setComment(userReview.comment);
      } else {
        setExistingUserReviewId(null);
      }
    }
  }, [user, selectedCourseId, reviews]);

  // Soumission d'un nouvel avis ou modification
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    if (profile.role !== "student") {
      toastError(fr.teachers.teacherCannotReviewNotice);
      return;
    }

    if (comment.trim().length < 20 || comment.trim().length > 1000) {
      toastError("Le commentaire doit comporter entre 20 et 1000 caractères.");
      return;
    }

    setIsSubmittingReview(true);
    try {
      const res = await saveReview({
        teacherId,
        courseId: selectedCourseId,
        authorId: user.id,
        rating,
        comment: comment.trim(),
        userRole: profile.role,
      });

      if (res.error) {
        toastError(res.error);
        setIsSubmittingReview(false);
        return;
      }

      trackEvent("avis_depose", {
        teacherId,
        courseId: selectedCourseId,
        rating,
        isEdit: !!existingUserReviewId,
      });

      // Nettoyer le brouillon
      if (typeof window !== "undefined") {
        localStorage.removeItem(draftKey);
      }

      success(
        existingUserReviewId
          ? "Votre avis a bien été modifié."
          : "Votre avis a bien été publié."
      );

      // Recharger immédiatement sans recharger toute la page (recalcul en direct)
      await loadTeacherAndReviews();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Suppression de son avis
  const handleDeleteReview = async (reviewId: string) => {
    if (!user) return;
    if (!confirm("Êtes-vous sûr de vouloir supprimer votre avis ?")) return;

    const res = await deleteReview({ reviewId, authorId: user.id });
    if (res.success) {
      success("Votre avis a été supprimé.");
      setExistingUserReviewId(null);
      setComment("");
      setRating(5);
      await loadTeacherAndReviews();
    } else {
      toastError(res.error || fr.common.error);
    }
  };

  // Ajout immédiat d'un cours
  const handleAddNewCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim() || !user || !teacher) return;

    const instId = teacher.institutions[0]?.id || "inst-default";
    const created = await addCourseToTeacher({
      teacherId,
      institutionId: instId,
      courseName: newCourseName.trim(),
      creatorId: user.id,
    });

    setNewCourseName("");
    setIsAddingNewCourse(false);
    setSelectedCourseId(created.id);
    success("Le cours a été ajouté à la liste.");
    await loadTeacherAndReviews();
  };

  if (isLoading) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)]">
        <Container className="flex flex-col gap-6">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-96 w-full" />
        </Container>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)]">
        <Container className="text-center">
          <Card className="py-12 max-w-[560px] mx-auto">
            <h1 className="text-xl font-bold font-display text-[var(--text-on-dark)]">
              Enseignant introuvable
            </h1>
            <p className="text-small text-[var(--text-muted-on-dark)] mt-2">
              La fiche demandée n’existe pas ou a été déplacée.
            </p>
            <Link href="/recherche" className="inline-block mt-4">
              <Button variant="primary">Retourner à la recherche</Button>
            </Link>
          </Card>
        </Container>
      </div>
    );
  }

  const isVerifiedTeacher = teacher.status === "verified";
  const visibleReviews = reviews.slice(0, visibleCount);

  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container className="flex flex-col gap-[var(--space-8)]">
        {/* Navigation retour */}
        <div>
          <Link
            href="/recherche"
            className="inline-flex items-center gap-[var(--space-2)] text-small text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4 mb-[var(--space-4)]"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--green)]" />
            <span>{fr.teachers.searchTitle}</span>
          </Link>

          {/* En-tête de fiche */}
          <Card className="flex flex-col gap-[var(--space-6)]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-6)]">
              <div className="flex flex-col gap-[var(--space-2)]">
                <div className="flex items-center gap-[var(--space-3)] flex-wrap">
                  <h1 className="text-[clamp(1.75rem,5vw,3rem)] font-display font-bold text-[var(--text-on-dark)] break-words-custom text-balance leading-tight">
                    {teacher.full_name}
                  </h1>
                  {isVerifiedTeacher ? (
                    <Badge type="verified_teacher" />
                  ) : (
                    <Badge type="unverified" />
                  )}
                </div>

                {/* Établissements rattachés */}
                <div className="flex items-center gap-[var(--space-2)] text-base text-[var(--text-muted-on-dark)] flex-wrap break-words-custom">
                  <School className="h-4 w-4 text-[var(--green)] shrink-0" />
                  <span>
                    {teacher.institutions.length > 0
                      ? teacher.institutions
                          .map((inst) =>
                            inst.start_year
                              ? `${inst.name} (depuis ${inst.start_year})`
                              : inst.name
                          )
                          .join(", ")
                      : "Aucun établissement rattaché"}
                  </span>
                </div>

                {/* Cours dispensés */}
                {teacher.courses.length > 0 && (
                  <div className="flex items-center gap-[var(--space-2)] text-small text-[var(--text-muted-on-dark)] flex-wrap mt-[var(--space-1)] break-words-custom">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Cours : {teacher.courses.map((c) => c.name).join(" · ")}
                    </span>
                  </div>
                )}
              </div>

              {/* Moyenne grand format (chiffres tabulaires) & étoiles vertes */}
              <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center p-[var(--space-4)] md:p-0 bg-[var(--black-3)] md:bg-transparent rounded-[var(--radius-md)] shrink-0">
                <div className="flex items-baseline gap-[var(--space-2)]">
                  <span className="text-4xl md:text-5xl font-bold font-display tabular-nums text-[var(--white)]">
                    {averageRating > 0 ? averageRating.toFixed(1) : "—"}
                  </span>
                  <span className="text-base text-[var(--text-muted-on-dark)]">/ 5</span>
                </div>
                <div className="flex flex-col items-end gap-[var(--space-1)]">
                  <StarRating rating={averageRating} size="md" />
                  <span className="text-small text-[var(--text-muted-on-dark)] font-medium tabular-nums">
                    {totalReviews} avis au total
                  </span>
                </div>
              </div>
            </div>

            {/* Bouton secondaire « C’est moi : revendiquer cette fiche » visible pour un enseignant connecté */}
            {profile?.role === "teacher" && teacher.claimed_by !== user?.id && (
              <div className="border-t border-[var(--line)] pt-[var(--space-4)] flex items-center justify-between flex-wrap gap-[var(--space-2)]">
                <span className="text-small text-[var(--text-muted-on-dark)]">
                  Vous êtes cet enseignant ? Revendiquez votre profil pour certifier vos cours.
                </span>
                <Link href={`/enseignants/${teacher.id}/revendiquer`}>
                  <Button variant="secondary" className="gap-[var(--space-2)]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{fr.teachers.claimButton}</span>
                  </Button>
                </Link>
              </div>
            )}

            {/* Droit de réponse de l’enseignant */}
            <div className="border-t border-[var(--line)] pt-[var(--space-3)] flex items-center justify-between flex-wrap gap-[var(--space-2)] text-small text-[var(--text-muted-on-dark)]">
              <span>Transparence et équité : chaque enseignant dispose d’un droit de réponse officiel.</span>
              <button
                type="button"
                onClick={() => setIsReplyModalOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4"
              >
                <Reply className="h-4 w-4 text-[var(--green)]" />
                <span>Droit de réponse de l’enseignant</span>
              </button>
            </div>
          </Card>
        </div>

        {/* Bannière d'avertissement S4 + S7 : tant que status !== 'verified' */}
        {!isVerifiedTeacher && (
          <div>
            <WarningBanner message={fr.banner.unconfirmedTeacher} />
          </div>
        )}

        {/* Section Avis et Répartition */}
        <section className="flex flex-col gap-[var(--space-6)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-4)] border-b border-[var(--line)] pb-[var(--space-4)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--text-on-dark)]">
                {fr.teachers.reviewsSectionTitle}
              </h2>
              <p className="text-small text-[var(--text-muted-on-dark)]">
                Avis d’étudiants certifiés selon le principe de recoupement de la plateforme.
              </p>
            </div>

            {/* Filtre par cours */}
            {teacher.courses.length > 0 && (
              <div className="flex items-center gap-[var(--space-2)] min-w-[240px]">
                <Combobox
                  value={courseFilter}
                  onChange={(val) => setCourseFilter(val)}
                  options={[
                    { value: "all", label: `Tous les cours (${totalReviews})` },
                    ...teacher.courses.map((c) => ({
                      value: c.id,
                      label: c.name,
                    })),
                  ]}
                  placeholder="Filtrer par cours…"
                  searchPlaceholder="Rechercher un cours…"
                />
              </div>
            )}
          </div>

          {/* Répartition des notes */}
          {totalReviews > 0 && (
            <Card className="flex flex-col md:flex-row items-center gap-[var(--space-8)] justify-around">
              <div className="flex flex-col items-center text-center">
                <span className="text-5xl font-bold font-display tabular-nums text-[var(--white)]">
                  {averageRating.toFixed(1)}
                </span>
                <StarRating rating={averageRating} size="md" className="my-[var(--space-2)]" />
                <span className="text-small text-[var(--text-muted-on-dark)]">
                  Basé sur {totalReviews} avis
                </span>
              </div>
              <div className="w-full md:w-auto">
                <RatingDistribution distribution={distribution} totalReviews={totalReviews} />
              </div>
            </Card>
          )}

          {/* Formulaire de dépôt ou modification d'avis */}
          <Card>
            <div className="flex flex-col gap-[var(--space-4)]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[var(--line)] pb-[var(--space-3)]">
                <h3 className="text-lg font-bold font-display text-[var(--text-on-dark)] flex items-center gap-[var(--space-2)]">
                  <MessageSquare className="h-5 w-5 text-[var(--green)]" />
                  <span>
                    {existingUserReviewId
                      ? "Modifier mon avis"
                      : "Déposer un avis sur cet enseignant"}
                  </span>
                </h3>
                {existingUserReviewId && (
                  <Button
                    variant="ghost"
                    onClick={() => handleDeleteReview(existingUserReviewId)}
                    className="text-[var(--error)] hover:text-[var(--error)] gap-1 text-small min-h-[38px]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Supprimer mon avis</span>
                  </Button>
                )}
              </div>

              {/* Cas 1 : Visiteur non connecté */}
              {!user && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-[var(--space-4)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)]">
                  <div className="flex items-center gap-[var(--space-3)]">
                    <Lock className="h-5 w-5 text-[var(--text-muted-on-dark)] shrink-0" />
                    <span className="text-small font-medium text-[var(--text-on-dark)]">
                      {fr.teachers.loginToReviewNotice}
                    </span>
                  </div>
                  <Link href={`/connexion?next=/enseignants/${teacher.id}`}>
                    <Button variant="primary" className="whitespace-nowrap">
                      {fr.common.login}
                    </Button>
                  </Link>
                </div>
              )}

              {/* Cas 2 : Compte Enseignant connecté */}
              {user && profile?.role === "teacher" && (
                <div className="p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)] text-small text-[var(--text-muted-on-dark)] flex items-center gap-[var(--space-2)]">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{fr.teachers.teacherCannotReviewNotice}</span>
                </div>
              )}

              {/* Cas 3 : Étudiant connecté */}
              {user && profile?.role === "student" && (
                <form onSubmit={handleReviewSubmit} className="flex flex-col gap-[var(--space-4)]">
                  {/* Choix du cours */}
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <label className="text-small font-semibold text-[var(--text-on-dark)]">
                      Cours suivi :
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-[var(--space-2)]">
                      <div className="flex-1">
                        <Combobox
                          value={selectedCourseId}
                          onChange={(val) => setSelectedCourseId(val)}
                          options={teacher.courses.map((c) => ({
                            value: c.id,
                            label: c.name,
                          }))}
                          placeholder="Sélectionner le cours…"
                          searchPlaceholder="Rechercher un cours…"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsAddingNewCourse(!isAddingNewCourse)}
                        className="text-small text-[var(--green)] font-medium hover:underline inline-flex items-center gap-1 shrink-0 px-2 py-2 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Mon cours n’est pas dans la liste</span>
                      </button>
                    </div>

                    {/* Bloc d'ajout d'un nouveau cours */}
                    {isAddingNewCourse && (
                      <div className="mt-[var(--space-2)] p-[var(--space-3)] bg-[var(--black-3)] border border-[var(--line)] rounded-[var(--radius-md)] flex flex-col sm:flex-row items-center gap-[var(--space-2)]">
                        <Input
                          placeholder="Intitulé du nouveau cours…"
                          value={newCourseName}
                          onChange={(e) => setNewCourseName(e.target.value)}
                          className="h-[44px] text-small"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleAddNewCourse}
                          disabled={!newCourseName.trim()}
                          className="shrink-0 min-h-[44px] text-small"
                        >
                          Ajouter ce cours
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Saisie de la note (étoiles tactiles 44px + clavier) */}
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <label className="text-small font-semibold text-[var(--text-on-dark)]">
                      Votre note :
                    </label>
                    <div className="flex items-center gap-[var(--space-3)]">
                      <StarRating
                        rating={rating}
                        interactive
                        onChange={(r) => setRating(r)}
                      />
                      <span className="font-bold tabular-nums text-lg font-display text-[var(--green)]">
                        {rating} / 5
                      </span>
                    </div>
                  </div>

                  {/* Commentaire (20 à 1000 caractères avec compteur en direct) */}
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <div className="flex items-center justify-between">
                      <label htmlFor="review-comment" className="text-small font-semibold text-[var(--text-on-dark)]">
                        Votre commentaire :
                      </label>
                      <span
                        className={`text-xs tabular-nums ${
                          comment.trim().length >= 20 && comment.trim().length <= 1000
                            ? "text-[var(--text-muted-on-dark)]"
                            : "text-[var(--error)] font-medium"
                        }`}
                      >
                        {comment.trim().length} / 1000 (min. 20)
                      </span>
                    </div>
                    <textarea
                      id="review-comment"
                      rows={4}
                      placeholder="Décrivez avec sincérité la clarté du cours, l’accompagnement pédagogique, l’organisation et vos impressions générales (minimum 20 caractères)…"
                      value={comment}
                      onChange={handleCommentChange}
                      className="w-full p-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--black-2)] text-[var(--text-on-dark)] placeholder:text-[var(--text-muted-on-dark)] text-base focus:border-[var(--green)] focus:outline-none leading-relaxed"
                      required
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={isSubmittingReview}
                      disabled={comment.trim().length < 20 || comment.trim().length > 1000}
                      className="w-full sm:w-auto"
                    >
                      {existingUserReviewId ? "Mettre à jour mon avis" : "Publier mon avis"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>

          {/* Liste des avis existants */}
          <div className="flex flex-col gap-[var(--space-4)]">
            {reviews.length === 0 ? (
              <Card className="py-[var(--space-8)] text-center text-[var(--text-muted-on-dark)]">
                {fr.teachers.noReviews}
              </Card>
            ) : (
              visibleReviews.map((rev) => {
                const isOwnReview = user?.id === rev.author_id;

                return (
                  <Card key={rev.id} className="flex flex-col gap-[var(--space-3)]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-2)]">
                      <div className="flex items-center gap-[var(--space-3)] flex-wrap">
                        {/* Auteur anonymisé selon S6 : "Étudiant(e) · [établissement du cours]" */}
                        <span className="font-semibold text-small text-[var(--text-on-dark)]">
                          {rev.display_author}
                        </span>

                        {/* Badge de confiance (S6) */}
                        {rev.confidence_level === "verified" ? (
                          <Badge type="verified_review" />
                        ) : rev.confidence_level === "student_verified" ? (
                          <Badge type="verified_student" />
                        ) : (
                          <Badge type="unverified" />
                        )}

                        {isOwnReview && (
                          <span className="text-xs border border-[var(--green)] text-[var(--green)] font-semibold px-2 py-0.5 rounded-full">
                            Mon avis
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-[var(--space-3)]">
                        <StarRating rating={rev.rating} size="sm" />
                        <span className="text-xs text-[var(--text-muted-on-dark)]">
                          {new Date(rev.created_at).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Cours concerné */}
                    <div className="text-xs font-medium text-[var(--green)] flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      <span>{rev.course_name}</span>
                    </div>

                    {/* Commentaire de l'avis */}
                    <p className="text-base leading-relaxed text-[var(--text-on-dark)] whitespace-pre-line">
                      {rev.comment}
                    </p>

                    {/* Actions de l'avis */}
                    <div className="flex items-center justify-between pt-[var(--space-2)] border-t border-[var(--line)] mt-[var(--space-1)]">
                      {isOwnReview ? (
                        <div className="flex items-center gap-[var(--space-4)]">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCourseId(rev.course_id);
                              window.scrollTo({ top: 400, behavior: "smooth" });
                            }}
                            className="text-xs text-[var(--text-on-dark)] font-medium hover:underline decoration-[var(--green)] inline-flex items-center gap-1"
                          >
                            <Edit2 className="h-3 w-3" />
                            <span>Modifier cet avis</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="text-xs text-[var(--error)] font-medium hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Supprimer cet avis</span>
                          </button>
                        </div>
                      ) : (
                        <div />
                      )}

                      <button
                        type="button"
                        onClick={() => setIsReportModalOpen(true)}
                        className="text-xs text-[var(--text-muted-on-dark)] hover:text-[var(--error)] font-medium inline-flex items-center gap-1 transition-colors"
                      >
                        <Flag className="h-3 w-3" />
                        <span>Signaler cet avis</span>
                      </button>
                    </div>
                  </Card>
                );
              })
            )}

            {/* Pagination « Voir plus » par lots de 10 */}
            {reviews.length > visibleCount && (
              <div className="text-center pt-[var(--space-2)]">
                <Button
                  variant="secondary"
                  onClick={() => setVisibleCount((prev) => prev + 10)}
                  className="w-full sm:w-auto"
                >
                  {fr.common.viewMore} ({reviews.length - visibleCount} restants)
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Modales Bientôt disponible */}
        <ComingSoonModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          featureName="Signaler un avis"
          featureTitle="Signaler un avis"
          featureDescription="Le système de signalement et de modération communautaire pour propos diffamatoires ou non conformes sera disponible sous peu. Laissez votre e-mail pour être informé(e)."
        />

        <ComingSoonModal
          isOpen={isReplyModalOpen}
          onClose={() => setIsReplyModalOpen(false)}
          featureName="Droit de réponse de l’enseignant"
          featureTitle="Droit de réponse de l’enseignant"
          featureDescription="Cette fonctionnalité permettra aux enseignants certifiés de publier une réponse officielle sous les avis déposés. Laissez votre adresse e-mail pour être averti(e) dès sa mise en place."
        />
      </Container>
    </div>
  );
}
