"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import {
  searchTeachers,
  getTeacherReviews,
  getInstitutions,
  PublicReviewItem,
} from "@/lib/data/teachers";
import {
  getStudentVerificationStatus,
  submitStudentVerification,
  VerificationRequestWithDetails,
} from "@/lib/data/verifications";
import { trackEvent } from "@/lib/data/events";
import { Institution } from "@/types/database";
import { fr } from "@/content/fr";
import {
  User,
  Mail,
  Globe,
  Shield,
  LogOut,
  BookOpen,
  ExternalLink,
  Upload,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

export default function AccountPage() {
  const router = useRouter();
  const { user, profile, isLoading, signOut } = useAuth();
  const { success, error: toastError } = useToast();
  const [mounted, setMounted] = useState(false);

  // Avis utilisateur
  const [userReviews, setUserReviews] = useState<Array<PublicReviewItem & { teacher_name: string }>>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  // Statut de vérification étudiante
  const [verifRequest, setVerifRequest] = useState<VerificationRequestWithDetails | null>(null);
  const [verifLoading, setVerifLoading] = useState(true);
  const [showUploadForm, setShowUploadForm] = useState(false);

  // Formulaire d'envoi d'attestation
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selectedInstId, setSelectedInstId] = useState<string>("new");
  const [customInstName, setCustomInstName] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [isSubmittingDoc, setIsSubmittingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Accordéon des paramètres secondaires dans Mes informations
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !user) {
      router.push("/connexion?next=/compte");
    }
  }, [mounted, isLoading, user, router]);

  const loadAccountData = async () => {
    if (!user) return;

    if (profile?.role === "student") {
      const v = await getStudentVerificationStatus(user.id);
      setVerifRequest(v);
      setVerifLoading(false);

      const insts = await getInstitutions();
      setInstitutions(insts);
      if (insts.length > 0 && selectedInstId === "new") {
        setSelectedInstId(insts[0].id);
      }

      const teachers = await searchTeachers("");
      const allUserReviews: Array<PublicReviewItem & { teacher_name: string }> = [];
      for (const t of teachers) {
        const revData = await getTeacherReviews(t.id);
        const userMatching = revData.reviews.filter((r) => r.author_id === user.id);
        userMatching.forEach((r) => {
          allUserReviews.push({
            ...r,
            teacher_name: t.full_name,
          });
        });
      }
      setUserReviews(allUserReviews);
      setReviewsLoading(false);
    } else {
      setVerifLoading(false);
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    if (mounted && user) {
      loadAccountData();
    }
  }, [mounted, user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        toastError("Le fichier dépasse la limite autorisée de 5 Mo.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !selectedFile) {
      toastError("Veuillez sélectionner un fichier à téléverser.");
      return;
    }
    if (!consentChecked) {
      toastError("Veuillez certifier l’authenticité de votre document.");
      return;
    }

    setIsSubmittingDoc(true);
    try {
      const targetInstName =
        selectedInstId === "new"
          ? customInstName.trim()
          : institutions.find((i) => i.id === selectedInstId)?.name || "Établissement inconnu";

      const res = await submitStudentVerification({
        userId: user.id,
        userName: profile.full_name,
        userEmail: user.email,
        institutionId: selectedInstId !== "new" ? selectedInstId : undefined,
        institutionName: targetInstName,
        file: selectedFile,
      });

      if (res.error) {
        toastError(res.error);
        setIsSubmittingDoc(false);
        return;
      }

      trackEvent("document_envoye", { type: "student_enrollment" });
      success("Ton attestation a été envoyée pour vérification.");
      setShowUploadForm(false);
      setSelectedFile(null);
      await loadAccountData();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
    } finally {
      setIsSubmittingDoc(false);
    }
  };

  if (!mounted || isLoading) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)]">
        <Container className="flex flex-col gap-[var(--space-6)] max-w-3xl">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full" />
        </Container>
      </div>
    );
  }

  if (!user || !profile) return null;

  return (
    <div className="bg-[var(--black)] py-[var(--space-10)] md:py-[var(--space-14)] min-h-screen">
      <Container className="flex flex-col gap-[var(--space-6)] max-w-3xl">
        <h1 className="text-[var(--text-on-dark)] font-display text-2xl md:text-4xl font-bold">
          Mon espace personnel
        </h1>

        {/* =========================================================================
            BLOC 1 : MA VÉRIFICATION (Statut + Action)
            ========================================================================= */}
        <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)] p-[var(--space-6)]">
          <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[var(--line)] pb-[var(--space-3)]">
            <h2 className="text-lg font-bold font-display text-[var(--text-on-dark)]">
              Ma vérification
            </h2>
            {verifLoading ? (
              <Skeleton className="h-6 w-24" />
            ) : !verifRequest ? (
              <Badge type="unverified" />
            ) : verifRequest.status === "approved" ? (
              <Badge type="verified_student" />
            ) : verifRequest.status === "rejected" ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--error-bg)] text-[var(--error)] border border-[var(--error)]">
                <AlertCircle className="h-3 w-3" />
                Refusée
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--black-3)] text-[var(--white)] border border-[var(--white)]">
                <Clock className="h-3 w-3" />
                En attente
              </span>
            )}
          </div>

          {!verifLoading && !verifRequest && !showUploadForm && (
            <div className="flex flex-col gap-[var(--space-3)]">
              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                Prends une photo nette de ton certificat de scolarité, attestation d’inscription ou carte d’étudiant pour certifier tes avis.
              </p>
              <div>
                <Button
                  variant="primary"
                  onClick={() => setShowUploadForm(true)}
                  className="gap-2"
                >
                  <Upload className="h-4 w-4" />
                  <span>Charger mon attestation d’inscription</span>
                </Button>
              </div>
            </div>
          )}

          {!verifLoading && verifRequest && verifRequest.status === "pending" && (
            <div className="flex flex-col gap-2 p-3.5 rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--white)] text-small">
              <div className="flex items-center gap-2 font-semibold text-[var(--white)]">
                <Clock className="h-4 w-4 shrink-0" />
                <span>Document en cours d’examen</span>
              </div>
              <p className="text-xs text-[var(--text-muted-on-dark)]">
                Établissement : <strong className="text-[var(--text-on-dark)]">{verifRequest.institution_name}</strong>
              </p>
            </div>
          )}

          {!verifLoading && verifRequest && verifRequest.status === "approved" && (
            <div className="flex flex-col gap-2 p-3.5 rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--green)] text-small">
              <div className="flex items-center gap-2 font-semibold text-[var(--green)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Inscription étudiante validée</span>
              </div>
              <p className="text-xs text-[var(--text-muted-on-dark)]">
                Établissement certifié : {verifRequest.institution_name}
              </p>
            </div>
          )}

          {!verifLoading && verifRequest && verifRequest.status === "rejected" && !showUploadForm && (
            <div className="flex flex-col gap-3 p-3.5 rounded-[var(--radius-md)] bg-[var(--error-bg)] border-l-4 border-[var(--error)] text-small text-[var(--error)]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Demande refusée</span>
              </div>
              <p className="text-xs text-[var(--text-on-dark)]">
                Motif : {verifRequest.admin_note || "Document non conforme ou illisible."}
              </p>
              <div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowUploadForm(true)}
                  className="gap-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Déposer un nouveau document</span>
                </Button>
              </div>
            </div>
          )}

          {/* Formulaire d'envoi d'attestation */}
          {showUploadForm && (
            <form onSubmit={handleDocSubmit} className="flex flex-col gap-3 pt-2">
              <Combobox
                label="Établissement :"
                value={selectedInstId}
                onChange={(val) => setSelectedInstId(val)}
                options={[
                  ...institutions.map((i) => ({
                    value: i.id,
                    label: `${i.name} ${i.city ? `(${i.city})` : ""}`,
                  })),
                  { value: "new", label: "+ Autre établissement" },
                ]}
              />

              {selectedInstId === "new" && (
                <input
                  type="text"
                  placeholder="Nom de ton établissement"
                  value={customInstName}
                  onChange={(e) => setCustomInstName(e.target.value)}
                  className="w-full bg-[var(--black-3)] border border-[var(--line)] text-[var(--text-on-dark)] rounded-[var(--radius-md)] px-3 py-2 text-small focus:border-[var(--green)] outline-none"
                  required
                />
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--text-on-dark)] mb-1">
                  Document justificatif (PDF ou image, max 5 Mo)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="text-xs text-[var(--text-muted-on-dark)]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="consent"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="accent-[var(--green)]"
                  required
                />
                <label htmlFor="consent" className="text-xs text-[var(--text-muted-on-dark)]">
                  Je certifie être régulièrement inscrit(e) dans cet établissement
                </label>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingDoc}
                  disabled={!selectedFile || !consentChecked}
                >
                  Envoyer
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowUploadForm(false)}
                >
                  Annuler
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* =========================================================================
            BLOC 2 : MES AVIS
            ========================================================================= */}
        <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)] p-[var(--space-6)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-[var(--space-3)]">
            <h2 className="text-lg font-bold font-display text-[var(--text-on-dark)]">
              Mes avis ({userReviews.length})
            </h2>
            <Link
              href="/recherche"
              className="text-xs font-semibold text-[var(--green)] hover:underline"
            >
              Donner un nouvel avis
            </Link>
          </div>

          {reviewsLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : userReviews.length === 0 ? (
            <p className="text-small text-[var(--text-muted-on-dark)] py-2">
              {fr.account.reviewsEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {userReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-[var(--radius-md)] border border-[var(--line)] flex flex-col gap-2 bg-[var(--black-3)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/enseignants/${rev.teacher_id}`}
                      className="font-bold text-small text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] inline-flex items-center gap-1"
                    >
                      <span>{rev.teacher_name}</span>
                      <ExternalLink className="h-3 w-3 text-[var(--green)]" />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <StarRating rating={rev.rating} size="sm" />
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
                  </div>

                  <p className="text-xs text-[var(--text-on-dark)] line-clamp-2">
                    « {rev.comment} »
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* =========================================================================
            BLOC 3 : MES INFORMATIONS (Profil + Accordéon des paramètres secondaires)
            ========================================================================= */}
        <Card className="flex flex-col gap-[var(--space-4)] bg-[var(--black-2)] p-[var(--space-6)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-[var(--space-3)]">
            <h2 className="text-lg font-bold font-display text-[var(--text-on-dark)]">
              Mes informations
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
              className="text-xs text-[var(--text-muted-on-dark)] hover:text-[var(--white)] gap-1"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Se déconnecter</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-small">
            <div>
              <span className="text-xs text-[var(--text-muted-on-dark)] block">Nom</span>
              <span className="font-semibold text-[var(--text-on-dark)]">{profile.full_name}</span>
            </div>
            <div>
              <span className="text-xs text-[var(--text-muted-on-dark)] block">E-mail</span>
              <span className="font-semibold text-[var(--text-on-dark)] truncate block">{user.email}</span>
            </div>
          </div>

          {/* Accordéon pour les paramètres secondaires */}
          <div className="border-t border-[var(--line)] pt-2">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="flex items-center justify-between w-full text-xs font-semibold text-[var(--text-muted-on-dark)] hover:text-[var(--white)] py-1"
            >
              <span>Paramètres du compte</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  isSettingsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isSettingsOpen && (
              <div className="flex flex-col gap-2 pt-2 text-xs text-[var(--text-muted-on-dark)] animate-fade-in">
                <p>Pays : {profile.country || "Non renseigné"}</p>
                <p>Rôle : {profile.role === "student" ? "Étudiant" : profile.role === "teacher" ? "Enseignant" : "Administrateur"}</p>
                <Link
                  href="/mentions-legales"
                  className="text-[var(--green)] hover:underline pt-1 inline-block"
                >
                  Conditions d’utilisation et confidentialité
                </Link>
              </div>
            )}
          </div>
        </Card>
      </Container>
    </div>
  );
}
