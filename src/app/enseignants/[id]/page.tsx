"use client";

import React, { useState, useEffect, use, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WarningBanner } from "@/components/ui/warning-banner";
import { StarRating, RatingDistribution } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import {
  getTeacherById,
  getTeacherReviews,
  searchTeachers,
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
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { ComingSoonModal } from "@/components/ui/coming-soon-modal";
import { FirstReviewSheet } from "@/components/reviews/first-review-sheet";
import { trackEvent } from "@/lib/data/events";

interface TeacherPageProps {
  params: Promise<{ id: string }>;
}

export default function TeacherDetailPage({ params }: TeacherPageProps) {
  const { id: teacherId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();
  const { success, error: toastError } = useToast();

  const [teacher, setTeacher] = useState<TeacherWithDetails | null>(null);
  const [peerTeachers, setPeerTeachers] = useState<TeacherWithDetails[]>([]);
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

  // État de la feuille d'avis
  const [isReviewSheetOpen, setIsReviewSheetOpen] = useState(false);
  const [existingUserReview, setExistingUserReview] = useState<{
    id: string;
    rating: number;
    course_id: string;
    comment: string;
  } | null>(null);

  // Suite après publication
  const [justPublishedInfo, setJustPublishedInfo] = useState<{
    message: string;
    ratingChangeText?: string;
  } | null>(null);
  const [highlightedReviewId, setHighlightedReviewId] = useState<string | null>(null);
  const reviewsSectionRef = useRef<HTMLDivElement | null>(null);

  // Menu Partager
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Modale Signalement
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});

  useEffect(() => {
    trackEvent("page_vue", { page: "fiche_enseignant", teacherId });
    trackEvent("fiche_vue", { teacherId });
  }, [teacherId]);

  const loadTeacherAndReviews = async () => {
    const t = await getTeacherById(teacherId);
    setTeacher(t);

    if (t) {
      const revData = await getTeacherReviews(teacherId, courseFilter);
      setReviews(revData.reviews);
      setAverageRating(revData.averageRating);
      setTotalReviews(revData.totalReviews);
      setDistribution(revData.distribution);

      const instName = t.institutions[0]?.name || "";
      if (instName) {
        const peers = await searchTeachers(instName);
        setPeerTeachers(peers.filter((p) => p.id !== t.id).slice(0, 3));
      }
      return { teacher: t, revData };
    }
    setIsLoading(false);
    return null;
  };

  useEffect(() => {
    void loadTeacherAndReviews().finally(() => setIsLoading(false));
  }, [teacherId, courseFilter]);

  // Ouverture automatique avec ?avis=1
  useEffect(() => {
    if (!isLoading && teacher && searchParams.get("avis") === "1") {
      if (profile?.role !== "teacher") {
        trackEvent("avis_clic", { teacherId, source: "url_param" });
        setIsReviewSheetOpen(true);
      }
    }
  }, [isLoading, teacher, searchParams, profile?.role, teacherId]);

  // Détection d'un avis existant de l'utilisateur
  useEffect(() => {
    if (user && reviews.length > 0) {
      const userReview = reviews.find((r) => r.author_id === user.id);
      if (userReview) {
        setExistingUserReview({
          id: userReview.id,
          rating: userReview.rating,
          course_id: userReview.course_id,
          comment: userReview.comment,
        });
      } else {
        setExistingUserReview(null);
      }
    } else {
      setExistingUserReview(null);
    }
  }, [user, reviews]);

  const handleOpenReviewSheet = () => {
    if (profile?.role === "teacher") {
      toastError(fr.teachers.teacherCannotReviewNotice);
      return;
    }
    trackEvent("avis_clic", { teacherId, source: "bouton_fiche" });
    setIsReviewSheetOpen(true);
  };

  const handleReviewPublished = async (info: {
    rating: number;
    comment: string;
    courseId: string;
    isUpdate: boolean;
  }) => {
    const prevAverage = averageRating;
    const prevTotal = totalReviews;

    setIsReviewSheetOpen(false);
    setActiveTab("reviews");
    const updated = await loadTeacherAndReviews();

    const newAverage = updated?.revData.averageRating ?? prevAverage;
    const isFirstEver = prevTotal === 0 && !info.isUpdate;

    const mainMessage = isFirstEver
      ? `${fr.reviewFlow.firstToRateToast} ${teacher?.full_name || ""}`.trim()
      : fr.reviewFlow.publishedToast;

    let ratingChangeText: string | undefined;
    if (!isFirstEver && prevAverage > 0 && newAverage > 0 && prevAverage.toFixed(1) !== newAverage.toFixed(1)) {
      ratingChangeText = `La moyenne passe de ${prevAverage.toFixed(1).replace(".", ",")} à ${newAverage.toFixed(1).replace(".", ",")}`;
    }

    setJustPublishedInfo({ message: mainMessage, ratingChangeText });
    success(mainMessage);

    const newRev = updated?.revData.reviews.find((r) => r.author_id === user?.id) || updated?.revData.reviews[0];
    if (newRev) {
      setHighlightedReviewId(newRev.id);
      setTimeout(() => setHighlightedReviewId(null), 3500);
    }
    setTimeout(() => {
      reviewsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const getShareUrl = () => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/enseignants/${teacherId}?avis=1`;
  };

  const handleShareCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(getShareUrl());
      setIsCopied(true);
      success("Lien copié dans le presse-papier !");
      setTimeout(() => setIsCopied(false), 2000);
      setIsShareMenuOpen(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (typeof window !== "undefined") {
      trackEvent("apres_avis_whatsapp_clic", { teacherId });
      const text = encodeURIComponent(
        `Donne ton avis sur ${teacher?.full_name} sur Evalprof : ${getShareUrl()}`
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
                  {totalReviews > 0
                    ? `${totalReviews} ${totalReviews > 1 ? "étudiants ont déjà donné leur avis" : "étudiant a déjà donné son avis"}`
                    : "Aucun avis pour l’instant"}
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
              {existingUserReview ? "Modifier mon avis" : fr.teachers.leaveReviewButton}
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

              <div ref={reviewsSectionRef} className="scroll-mt-20" />

              {/* Carte unique de suite après publication */}
              {justPublishedInfo && (
                <Card
                  className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)] border-[var(--green)] p-[var(--space-5)] animate-fade-in"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-[var(--green)] font-semibold text-small">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{justPublishedInfo.message}</span>
                    </div>
                    {justPublishedInfo.ratingChangeText && (
                      <p className="text-xs text-[var(--text-muted-on-dark)] pl-6">
                        {justPublishedInfo.ratingChangeText}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-[var(--space-3)] pt-[var(--space-3)] border-t border-[var(--line)]">
                    <p className="text-small font-medium text-[var(--text-on-dark)]">
                      {fr.reviewFlow.followUpTitle}
                    </p>
                    <Link
                      href="/compte"
                      onClick={() =>
                        trackEvent("apres_avis_preuve_clic", { teacherId })
                      }
                      className="w-fit"
                    >
                      <Button variant="primary" size="sm" className="gap-1.5">
                        <span>{fr.reviewFlow.followUpCta}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>

                    <div className="flex flex-col gap-2 pt-2 text-xs text-[var(--text-muted-on-dark)]">
                      {peerTeachers.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium text-[var(--text-on-dark)]">
                            {fr.reviewFlow.rateAnotherTitle} :
                          </span>
                          {peerTeachers.map((peer) => (
                            <Link
                              key={peer.id}
                              href={`/enseignants/${peer.id}?avis=1`}
                              onClick={() =>
                                trackEvent("apres_avis_autre_prof_clic", {
                                  teacherId,
                                  targetTeacherId: peer.id,
                                })
                              }
                              className="text-[var(--green)] hover:underline underline-offset-4"
                            >
                              {peer.full_name}
                            </Link>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleShareWhatsApp}
                        className="inline-flex items-center gap-1.5 text-[var(--text-muted-on-dark)] hover:text-[var(--white)] underline underline-offset-4 w-fit"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[var(--green)]" />
                        <span>{fr.reviewFlow.shareWhatsapp}</span>
                      </button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Liste des avis (lots de 5) */}
              {reviews.length === 0 ? (
                <Card className="py-10 text-center flex flex-col items-center gap-3 bg-[var(--black-2)]">
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Sois le premier à donner ton avis sur {teacher.full_name}
                  </p>
                  <Button variant="primary" size="sm" onClick={handleOpenReviewSheet}>
                    {fr.teachers.leaveReviewButton}
                  </Button>
                </Card>
              ) : (
                <div className="flex flex-col gap-[var(--space-3)]">
                  {visibleReviews.map((rev) => {
                    const isExpanded = !!expandedReviews[rev.id];
                    const isLongComment = rev.comment.length > 180;
                    const isHighlighted = highlightedReviewId === rev.id;

                    return (
                      <Card
                        key={rev.id}
                        className={`flex flex-col gap-[var(--space-3)] bg-[var(--black-2)] p-[var(--space-4)] transition-colors ${
                          isHighlighted ? "border-[var(--green)] ring-1 ring-[var(--green)]" : ""
                        }`}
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
            FEUILLE MODALE (SHEET) : PARCOURS PREMIER AVIS
            ========================================================================= */}
        <FirstReviewSheet
          isOpen={isReviewSheetOpen}
          onClose={() => setIsReviewSheetOpen(false)}
          teacher={teacher}
          existingReview={existingUserReview}
          onPublished={handleReviewPublished}
          onDeleted={loadTeacherAndReviews}
        />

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
