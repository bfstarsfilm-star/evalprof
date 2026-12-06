"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WarningBanner } from "@/components/ui/warning-banner";
import { StarRating, RatingDistribution } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet } from "@/components/ui/sheet";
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
import { fr } from "@/content/fr";
import {
  School,
  BookOpen,
  ArrowLeft,
  Share2,
  Check,
  Copy,
  MessageCircle,
  Flag,
  Trash2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { ComingSoonModal } from "@/components/ui/coming-soon-modal";
import { trackEvent } from "@/lib/data/events";

interface TeacherPageProps {
  params: Promise<{ id: string }>;
}

export default function TeacherDetailPage({ params }: TeacherPageProps) {
  const { id: teacherId } = use(params);
  const router = useRouter();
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
  const [activeTab, setActiveTab] = useState<"reviews" | "about">("reviews");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState<number>(5);

  // État du formulaire d'avis dans la feuille Sheet
  const [isReviewSheetOpen, setIsReviewSheetOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [existingUserReviewId, setExistingUserReviewId] = useState<string | null>(null);

  // Ajout d'un cours depuis le formulaire
  const [isAddingNewCourse, setIsAddingNewCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");

  // Menu Partager
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Modale Signalement
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});

  const draftKey = `profclass_draft_review_${teacherId}`;

  useEffect(() => {
    trackEvent("page_vue", { page: "fiche_enseignant", teacherId });
  }, [teacherId]);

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

  // Restauration brouillon
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft && !comment) {
        setComment(savedDraft);
      }
    }
  }, [draftKey]);

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setComment(val);
    if (typeof window !== "undefined") {
      localStorage.setItem(draftKey, val);
    }
  };

  // Détection d'un avis existant de l'utilisateur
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

  const handleOpenReviewSheet = () => {
    if (!user) {
      router.push(`/connexion?next=/enseignants/${teacherId}`);
      return;
    }
    if (profile?.role === "teacher") {
      toastError(fr.teachers.teacherCannotReviewNotice);
      return;
    }
    setIsReviewSheetOpen(true);
  };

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

      if (typeof window !== "undefined") {
        localStorage.removeItem(draftKey);
      }

      success(
        existingUserReviewId
          ? "Ton avis a été modifié avec succès."
          : "Ton avis a été publié avec succès."
      );

      setIsReviewSheetOpen(false);
      await loadTeacherAndReviews();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!user || !existingUserReviewId) return;
    if (!confirm("Es-tu sûr(e) de vouloir supprimer ton avis ?")) return;

    const res = await deleteReview({ reviewId: existingUserReviewId, authorId: user.id });
    if (res.success) {
      success("Ton avis a été supprimé.");
      setExistingUserReviewId(null);
      setComment("");
      setRating(5);
      setIsReviewSheetOpen(false);
      await loadTeacherAndReviews();
    } else {
      toastError(res.error || fr.common.error);
    }
  };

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

  const handleShareCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      success("Lien copié dans le presse-papier !");
      setTimeout(() => setIsCopied(false), 2000);
      setIsShareMenuOpen(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (typeof window !== "undefined") {
      const text = encodeURIComponent(
        `Découvre la fiche et les avis sur ${teacher?.full_name} sur Evalprof : ${window.location.href}`
      );
      window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
      setIsShareMenuOpen(false);
    }
  };

  const toggleExpand = (reviewId: string) => {
    setExpandedReviews((prev) => ({ ...prev, [reviewId]: !prev[reviewId] }));
  };

  if (isLoading) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)] min-h-screen">
        <Container className="flex flex-col gap-6 max-w-4xl">
          <Skeleton className="h-44 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-14 w-full rounded-[var(--radius-md)]" />
          <Skeleton className="h-72 w-full rounded-[var(--radius-lg)]" />
        </Container>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)] min-h-screen">
        <Container className="text-center max-w-lg mx-auto">
          <Card className="py-12 flex flex-col items-center gap-4">
            <h1 className="text-xl font-bold font-display text-[var(--text-on-dark)]">
              Enseignant introuvable
            </h1>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              La fiche demandée n’existe pas ou a été déplacée.
            </p>
            <Link href="/recherche">
              <Button variant="primary">Retourner à la recherche</Button>
            </Link>
          </Card>
        </Container>
      </div>
    );
  }

  const isVerifiedTeacher = teacher.status === "verified";
  const visibleReviews = reviews.slice(0, visibleCount);
  const mainInstitution = teacher.institutions[0]?.name || "Établissement non renseigné";

  return (
    <div className="bg-[var(--black)] py-[var(--space-8)] md:py-[var(--space-12)] min-h-screen">
      <Container className="flex flex-col gap-[var(--space-6)] max-w-4xl">
        {/* Navigation retour rapide */}
        <Link
          href="/classement"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted-on-dark)] hover:text-[var(--white)] transition-colors w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[var(--green)]" />
          <span>Retour au classement</span>
        </Link>

        {/* =========================================================================
            BLOC 1 : EN-TÊTE DE FICHE (Nom entier, École, Note en grand, Bouton avis + Partager)
            ========================================================================= */}
        <Card className="flex flex-col gap-[var(--space-6)] bg-[var(--black-2)] p-[var(--space-6)]">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-[var(--space-6)]">
            {/* Colonne gauche : Nom, école et badge */}
            <div className="flex flex-col gap-[var(--space-2)] flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-[var(--text-on-dark)] break-words-custom leading-tight">
                  {teacher.full_name}
                </h1>
                {isVerifiedTeacher ? (
                  <Badge type="verified_teacher" />
                ) : (
                  <Badge type="unverified" />
                )}
              </div>

              <div className="flex items-center gap-2 text-small text-[var(--text-muted-on-dark)] pt-0.5">
                <School className="h-4 w-4 text-[var(--green)] shrink-0" />
                <span className="truncate">{mainInstitution}</span>
              </div>
            </div>

            {/* Colonne droite : Note grand format */}
            <div className="flex items-baseline md:flex-col md:items-end justify-between shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--line)]">
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl md:text-5xl font-bold font-display tabular-nums text-[var(--white)]">
                  {averageRating > 0 ? averageRating.toFixed(1) : "—"}
                </span>
                <span className="text-small text-[var(--text-muted-on-dark)]">/ 5</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StarRating rating={averageRating} size="sm" />
                <span className="text-xs text-[var(--text-muted-on-dark)] tabular-nums">
                  {totalReviews} {totalReviews > 1 ? "avis" : "avis"}
                </span>
              </div>
            </div>
          </div>

          {/* Barre d'action : Bouton vert unique « Donne ton avis » + Bouton « Partager » */}
          <div className="flex items-center justify-between gap-[var(--space-3)] pt-[var(--space-4)] border-t border-[var(--line)]">
            <Button
              variant="primary"
              onClick={handleOpenReviewSheet}
              className="gap-2 flex-1 sm:flex-initial"
            >
              {existingUserReviewId ? "Modifier mon avis" : fr.teachers.leaveReviewButton}
            </Button>

            {/* Menu de partage */}
            <div className="relative">
              <Button
                variant="secondary"
                onClick={() => setIsShareMenuOpen(!isShareMenuOpen)}
                className="gap-1.5 shrink-0"
                aria-label="Partager cette fiche"
              >
                <Share2 className="h-4 w-4" />
                <span className="hidden sm:inline">Partager</span>
              </Button>

              {isShareMenuOpen && (
                <div className="absolute right-0 bottom-full mb-2 w-48 rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)] shadow-dark p-1.5 flex flex-col gap-1 z-30 animate-fade-in">
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-on-dark)] hover:bg-[var(--black-2)] rounded-[var(--radius-sm)] transition-colors text-left"
                  >
                    <MessageCircle className="h-4 w-4 text-[var(--green)]" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareCopy}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-on-dark)] hover:bg-[var(--black-2)] rounded-[var(--radius-sm)] transition-colors text-left"
                  >
                    {isCopied ? (
                      <Check className="h-4 w-4 text-[var(--green)]" />
                    ) : (
                      <Copy className="h-4 w-4 text-[var(--text-muted-on-dark)]" />
                    )}
                    <span>{isCopied ? "Copié !" : "Copier le lien"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* =========================================================================
            BLOC 2 : BANNIÈRE D'AVERTISSEMENT (Tant que la fiche n'est pas vérifiée)
            ========================================================================= */}
        {!isVerifiedTeacher && (
          <div>
            <WarningBanner message={fr.banner.unconfirmedTeacher} />
          </div>
        )}

        {/* =========================================================================
            BLOC 3 : ONGLETS « Avis (N) » et « À propos »
            ========================================================================= */}
        <section className="flex flex-col gap-[var(--space-4)]">
          {/* En-tête des deux onglets */}
          <div className="flex items-center gap-2 border-b border-[var(--line)] pb-1">
            <button
              type="button"
              onClick={() => setActiveTab("reviews")}
              className={`px-4 py-2 text-small font-semibold rounded-t-[var(--radius-sm)] transition-colors ${
                activeTab === "reviews"
                  ? "text-[var(--green)] border-b-2 border-[var(--green)] bg-[var(--black-2)]"
                  : "text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
              }`}
            >
              Avis ({totalReviews})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("about")}
              className={`px-4 py-2 text-small font-semibold rounded-t-[var(--radius-sm)] transition-colors ${
                activeTab === "about"
                  ? "text-[var(--green)] border-b-2 border-[var(--green)] bg-[var(--black-2)]"
                  : "text-[var(--text-muted-on-dark)] hover:text-[var(--white)]"
              }`}
            >
              À propos
            </button>
          </div>

          {/* Contenu Onglet 1 : Avis */}
          {activeTab === "reviews" && (
            <div className="flex flex-col gap-[var(--space-4)]">
              {/* Petit sélecteur de cours si plusieurs */}
              {teacher.courses.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  <span className="text-xs text-[var(--text-muted-on-dark)] shrink-0">
                    Filtrer :
                  </span>
                  <button
                    type="button"
                    onClick={() => setCourseFilter("all")}
                    className={`text-xs px-2.5 py-1 rounded-[var(--radius-full)] border transition-colors shrink-0 ${
                      courseFilter === "all"
                        ? "bg-[var(--green)] text-[var(--on-green)] border-[var(--green)] font-semibold"
                        : "bg-[var(--black-2)] text-[var(--text-muted-on-dark)] border-[var(--line)] hover:text-[var(--white)]"
                    }`}
                  >
                    Tous ({totalReviews})
                  </button>
                  {teacher.courses.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCourseFilter(c.id)}
                      className={`text-xs px-2.5 py-1 rounded-[var(--radius-full)] border transition-colors shrink-0 ${
                        courseFilter === c.id
                          ? "bg-[var(--green)] text-[var(--on-green)] border-[var(--green)] font-semibold"
                          : "bg-[var(--black-2)] text-[var(--text-muted-on-dark)] border-[var(--line)] hover:text-[var(--white)]"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Liste des avis (lots de 5) */}
              {reviews.length === 0 ? (
                <Card className="py-10 text-center flex flex-col items-center gap-3 bg-[var(--black-2)]">
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    {fr.teachers.noReviews}
                  </p>
                  <Button variant="secondary" size="sm" onClick={handleOpenReviewSheet}>
                    Sois le premier à donner ton avis
                  </Button>
                </Card>
              ) : (
                <div className="flex flex-col gap-[var(--space-3)]">
                  {visibleReviews.map((rev) => {
                    const isExpanded = !!expandedReviews[rev.id];
                    const isLongComment = rev.comment.length > 180;

                    return (
                      <Card
                        key={rev.id}
                        className="flex flex-col gap-[var(--space-3)] bg-[var(--black-2)] p-[var(--space-4)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StarRating rating={rev.rating} size="sm" />
                            <span className="text-xs text-[var(--text-muted-on-dark)]">
                              · {new Date(rev.created_at).toLocaleDateString("fr-FR")}
                            </span>
                          </div>
                          <Badge
                            type={
                              rev.confidence_level === "verified"
                                ? "verified_review"
                                : rev.confidence_level === "student_verified"
                                ? "verified_student"
                                : "unverified"
                            }
                          />
                        </div>

                        {rev.course_name && (
                          <span className="text-xs font-semibold text-[var(--green)]">
                            {rev.course_name}
                          </span>
                        )}

                        <p className="text-small text-[var(--text-on-dark)] leading-relaxed">
                          «{" "}
                          {!isExpanded && isLongComment
                            ? `${rev.comment.slice(0, 180)}…`
                            : rev.comment}{" "}
                          »
                        </p>

                        <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-xs text-[var(--text-muted-on-dark)]">
                          {isLongComment ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(rev.id)}
                              className="text-[var(--green)] hover:underline"
                            >
                              {isExpanded ? "Réduire" : "Lire la suite"}
                            </button>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            onClick={() => setIsReportModalOpen(true)}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-on-dark)] transition-colors"
                          >
                            <Flag className="h-3 w-3" />
                            <span>Signaler</span>
                          </button>
                        </div>
                      </Card>
                    );
                  })}

                  {/* Bouton Voir plus d'avis */}
                  {reviews.length > visibleCount && (
                    <div className="pt-2 flex justify-center">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setVisibleCount((prev) => prev + 5)}
                      >
                        Voir plus d’avis
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contenu Onglet 2 : À propos */}
          {activeTab === "about" && (
            <div className="flex flex-col gap-[var(--space-6)]">
              {/* Modules enseignés */}
              <Card className="flex flex-col gap-[var(--space-3)] bg-[var(--black-2)] p-[var(--space-5)]">
                <div className="flex items-center gap-2 text-[var(--green)] font-semibold text-small">
                  <BookOpen className="h-4 w-4" />
                  <span>Modules enseignés</span>
                </div>
                {teacher.courses.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {teacher.courses.map((course) => (
                      <div
                        key={course.id}
                        className="p-2.5 rounded-[var(--radius-sm)] bg-[var(--black-3)] border border-[var(--line)] text-small text-[var(--text-on-dark)]"
                      >
                        <span className="font-medium">{course.name}</span>
                        {course.code && (
                          <span className="text-xs text-[var(--text-muted-on-dark)] ml-2">
                            ({course.code})
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Aucun module renseigné pour l’instant.
                  </p>
                )}
              </Card>

              {/* Répartition des notes */}
              {totalReviews > 0 && (
                <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)] p-[var(--space-5)]">
                  <span className="font-semibold text-small text-[var(--text-on-dark)]">
                    Répartition des avis
                  </span>
                  <RatingDistribution
                    distribution={distribution}
                    totalReviews={totalReviews}
                  />
                </Card>
              )}

              {/* Positions / Classement */}
              <Card className="flex flex-col gap-[var(--space-3)] bg-[var(--black-2)] p-[var(--space-5)]">
                <span className="font-semibold text-small text-[var(--text-on-dark)]">
                  Position de l’enseignant
                </span>
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  Actuellement rattaché à <strong className="text-[var(--text-on-dark)]">{mainInstitution}</strong> au Burkina Faso.
                </p>
                <Link
                  href="/classement"
                  className="text-xs font-semibold text-[var(--green)] hover:underline inline-flex items-center gap-1 w-fit"
                >
                  <span>Voir dans le classement général</span>
                  <ArrowLeft className="h-3 w-3 rotate-180" />
                </Link>
              </Card>
            </div>
          )}
        </section>

        {/* =========================================================================
            FEUILLE MODALE (SHEET) : FORMULAIRE D'AVIS
            ========================================================================= */}
        <Sheet
          isOpen={isReviewSheetOpen}
          onClose={() => setIsReviewSheetOpen(false)}
          title={existingUserReviewId ? "Modifier ton avis" : "Donne ton avis"}
          description={`Pour ${teacher.full_name} (${mainInstitution})`}
        >
          <form onSubmit={handleReviewSubmit} className="flex flex-col gap-[var(--space-4)] pt-2">
            {/* Choix du cours */}
            <div>
              <label className="block text-small font-semibold text-[var(--text-on-dark)] mb-1.5">
                Cours suivi avec cet enseignant
              </label>
              {teacher.courses.length > 0 && !isAddingNewCourse ? (
                <div className="flex flex-col gap-2">
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] rounded-[var(--radius-md)] px-3 py-2 text-small focus:border-[var(--green)] outline-none"
                    required
                  >
                    {teacher.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.code ? `(${c.code})` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCourse(true)}
                    className="text-xs text-[var(--green)] hover:underline text-left inline-flex items-center gap-1 w-fit"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Le cours que j’ai suivi n’est pas listé</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Input
                    placeholder="Nom du cours (ex. : Relations presse)"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleAddNewCourse}
                    >
                      Ajouter ce cours
                    </Button>
                    {teacher.courses.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsAddingNewCourse(false)}
                      >
                        Annuler
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Note par étoiles */}
            <div>
              <label className="block text-small font-semibold text-[var(--text-on-dark)] mb-1.5">
                Ta note globale : <span className="text-[var(--green)]">{rating} / 5</span>
              </label>
              <div className="flex items-center gap-2 bg-[var(--black-3)] p-3 rounded-[var(--radius-md)] border border-[var(--line)]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 hover:scale-110 transition-transform"
                    aria-label={`Noter ${star} sur 5`}
                  >
                    <span
                      className={`text-2xl ${
                        star <= rating ? "text-[var(--green)]" : "text-[var(--line)]"
                      }`}
                    >
                      ★
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Commentaire */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-small font-semibold text-[var(--text-on-dark)]">
                  Ton commentaire
                </label>
                <span
                  className={`text-xs tabular-nums ${
                    comment.trim().length >= 20 && comment.trim().length <= 1000
                      ? "text-[var(--green)]"
                      : "text-[var(--text-muted-on-dark)]"
                  }`}
                >
                  {comment.trim().length} / 1000 (min. 20)
                </span>
              </div>
              <textarea
                value={comment}
                onChange={handleCommentChange}
                placeholder="Partage ton retour constructif sur la pédagogie, la clarté des explications et l’accompagnement…"
                rows={5}
                className="w-full bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] rounded-[var(--radius-md)] p-3 text-small focus:border-[var(--green)] outline-none resize-none leading-relaxed"
                required
              />
            </div>

            {/* Actions du formulaire */}
            <div className="flex flex-col gap-2 pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmittingReview}
                disabled={comment.trim().length < 20 || comment.trim().length > 1000}
                className="w-full"
              >
                {existingUserReviewId ? "Enregistrer les modifications" : "Publier mon avis"}
              </Button>

              {existingUserReviewId && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleDeleteReview}
                  className="text-[var(--error)] hover:text-[var(--error)] gap-1 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Supprimer mon avis</span>
                </Button>
              )}
            </div>
          </form>
        </Sheet>

        {/* Modale Signalement */}
        <ComingSoonModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          featureName="signalement_avis"
          featureTitle="Signaler un avis"
          featureDescription="Cette fonctionnalité sera bientôt active pour permettre de signaler les propos inappropriés à l’équipe de modération."
        />
      </Container>
    </div>
  );
}
