"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  FileText,
  BookOpen,
  ExternalLink,
  Upload,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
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

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !user) {
      router.push("/connexion?next=/compte");
    }
  }, [mounted, isLoading, user, router]);

  // Chargement des données du compte
  const loadAccountData = async () => {
    if (!user) return;

    if (profile?.role === "student") {
      // 1. Charger la vérification d'attestation
      const v = await getStudentVerificationStatus(user.id);
      setVerifRequest(v);
      setVerifLoading(false);

      // 2. Charger les institutions
      const insts = await getInstitutions();
      setInstitutions(insts);
      if (insts.length > 0 && selectedInstId === "new") {
        setSelectedInstId(insts[0].id);
      }

      // 3. Charger les avis déposés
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
  }, [mounted, user, profile]);

  // Gestion du fichier choisi
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
    if (!allowed.includes(file.type.toLowerCase())) {
      toastError("Format non autorisé. Seuls les fichiers PDF, JPG et PNG sont acceptés.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toastError("Le fichier dépasse la taille maximale autorisée de 5 Mo.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // Envoi de la demande de vérification
  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !selectedFile) return;

    if (!consentChecked) {
      toastError("Veuillez cocher la case de consentement pour poursuivre.");
      return;
    }

    let instName = customInstName.trim();
    if (selectedInstId !== "new") {
      const found = institutions.find((i) => i.id === selectedInstId);
      if (found) instName = found.name;
    }

    if (!instName) {
      toastError("Veuillez renseigner le nom de votre établissement.");
      return;
    }

    setIsSubmittingDoc(true);
    try {
      const res = await submitStudentVerification({
        userId: user.id,
        userName: profile.full_name,
        userEmail: user.email,
        institutionId: selectedInstId !== "new" ? selectedInstId : undefined,
        institutionName: instName,
        file: selectedFile,
      });

      if (res.error) {
        toastError(res.error);
        setIsSubmittingDoc(false);
        return;
      }

      trackEvent("document_envoye", {
        type: "student_enrollment",
        userId: user.id,
        institutionName: instName,
      });

      success("Votre attestation a bien été envoyée pour vérification.");
      setShowUploadForm(false);
      setSelectedFile(null);
      setConsentChecked(false);
      await loadAccountData();
    } catch (err: any) {
      toastError(err.message || fr.common.error);
    } finally {
      setIsSubmittingDoc(false);
    }
  };

  if (!mounted || isLoading) {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
        <Container className="flex flex-col gap-[var(--space-6)]">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full" />
        </Container>
      </div>
    );
  }

  if (!user || !profile) return null;

  const roleLabel =
    profile.role === "student"
      ? fr.roles.student
      : profile.role === "teacher"
      ? fr.roles.teacher
      : fr.roles.admin;

  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container className="flex flex-col gap-[var(--space-8)]">
        {/* En-tête de compte */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-4)]">
          <div className="flex flex-col gap-[var(--space-2)]">
            <h1 className="text-[var(--text-on-dark)]">
              {fr.account.title}
            </h1>
            <p className="text-lg text-[var(--text-muted-on-dark)]">
              {fr.account.subtitle}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
            className="gap-[var(--space-2)] shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>{fr.common.logout}</span>
          </Button>
        </div>

        {/* Profil utilisateur */}
        <Card>
          <div className="flex flex-col gap-[var(--space-4)]">
            <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)] border-b border-[var(--line)] pb-[var(--space-3)]">
              {fr.account.profileSection}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
              <div className="flex items-center gap-[var(--space-3)]">
                <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-small text-[var(--text-muted-on-dark)]">
                    {fr.account.nameLabel}
                  </div>
                  <div className="font-medium text-[var(--text-on-dark)]">
                    {profile.full_name}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-[var(--space-3)]">
                <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-small text-[var(--text-muted-on-dark)]">
                    {fr.account.emailLabel}
                  </div>
                  <div className="font-medium text-[var(--text-on-dark)] truncate">
                    {user.email}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-[var(--space-3)]">
                <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-small text-[var(--text-muted-on-dark)]">
                    {fr.account.roleLabel}
                  </div>
                  <div className="mt-1">
                    {profile.role === "student" ? (
                      <Badge type="verified_student" />
                    ) : profile.role === "teacher" ? (
                      <Badge type="verified_teacher" />
                    ) : (
                      <span className="font-semibold text-small text-[var(--green)]">
                        {roleLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {profile.country && (
                <div className="flex items-center gap-[var(--space-3)]">
                  <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-small text-[var(--text-muted-on-dark)]">
                      {fr.account.countryLabel}
                    </div>
                    <div className="font-medium text-[var(--text-on-dark)]">
                      {profile.country}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Espace Vérification Étudiant (Section A) */}
        {profile.role === "student" && (
          <Card>
            <div className="flex flex-col gap-[var(--space-4)]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[var(--line)] pb-[var(--space-3)]">
                <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)]">
                  {fr.account.studentStatusTitle}
                </h2>
                {verifLoading ? (
                  <Skeleton className="h-6 w-24" />
                ) : !verifRequest ? (
                  <Badge type="unverified" />
                ) : verifRequest.status === "approved" ? (
                  <Badge type="verified_student" />
                ) : verifRequest.status === "rejected" ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--error-bg)] text-[var(--error)] border border-[var(--error)]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Refusée
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-[var(--black-3)] text-[var(--white)] border border-[var(--white)]">
                    <Clock className="h-3.5 w-3.5" />
                    En attente de vérification
                  </span>
                )}
              </div>

              {/* Cas 1 : Aucune attestation fournie */}
              {!verifLoading && !verifRequest && !showUploadForm && (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <div className="flex items-center gap-[var(--space-2)] text-[var(--text-on-dark)] font-semibold">
                    <span>Statut : {fr.account.noStudentProofTitle}</span>
                  </div>
                  <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                    {fr.account.noStudentProofDesc}
                  </p>
                  <div>
                    <Button
                      variant="primary"
                      onClick={() => setShowUploadForm(true)}
                      className="gap-[var(--space-2)]"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Charger mon attestation d’inscription</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Cas 2 : Demande en attente de vérification */}
              {!verifLoading && verifRequest && verifRequest.status === "pending" && (
                <div className="flex flex-col gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--white)] text-[var(--text-on-dark)]">
                  <div className="flex items-center gap-[var(--space-2)] font-semibold">
                    <Clock className="h-5 w-5 shrink-0 text-[var(--white)]" />
                    <span>{fr.account.pendingProofTitle}</span>
                  </div>
                  <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                    {fr.account.pendingProofDesc}
                  </p>
                  <div className="text-xs text-[var(--text-muted-on-dark)] border-t border-[var(--line)] pt-[var(--space-2)] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Établissement déclaré : <strong className="text-[var(--text-on-dark)]">{verifRequest.institution_name}</strong>
                    </span>
                    <span>
                      Document : <em>{verifRequest.file_name}</em>
                    </span>
                  </div>
                </div>
              )}

              {/* Cas 3 : Inscription vérifiée et validée */}
              {!verifLoading && verifRequest && verifRequest.status === "approved" && (
                <div className="flex flex-col gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--green)] text-[var(--text-on-dark)]">
                  <div className="flex items-center gap-[var(--space-2)] font-semibold text-base text-[var(--green)]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>Inscription étudiante vérifiée</span>
                  </div>
                  <p className="text-small leading-relaxed text-[var(--text-on-dark)]">
                    Votre attestation d’inscription pour <strong>{verifRequest.institution_name}</strong> a été validée par l’équipe d’administration. Vos avis déposés portent désormais le niveau de confiance certifié.
                  </p>
                </div>
              )}

              {/* Cas 4 : Demande refusée avec motif explicite */}
              {!verifLoading && verifRequest && verifRequest.status === "rejected" && !showUploadForm && (
                <div className="flex flex-col gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--error-bg)] border-l-4 border-[var(--error)] text-[var(--error)]">
                  <div className="flex items-center gap-[var(--space-2)] font-semibold">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span>Demande refusée par l’administration</span>
                  </div>
                  <div className="text-small bg-[var(--black-2)] p-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--error)] text-[var(--text-on-dark)]">
                    <strong>Motif du refus :</strong> {verifRequest.admin_note || "Document non conforme ou illisible."}
                  </div>
                  <div>
                    <Button
                      variant="primary"
                      onClick={() => setShowUploadForm(true)}
                      className="gap-[var(--space-2)] text-small"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Déposer une nouvelle attestation</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Formulaire de dépôt d'attestation */}
              {showUploadForm && (
                <form
                  onSubmit={handleDocSubmit}
                  className="flex flex-col gap-[var(--space-4)] p-[var(--space-4)] bg-[var(--black-3)] rounded-[var(--radius-md)] border border-[var(--line)]"
                >
                  <h3 className="font-semibold text-base text-[var(--text-on-dark)] flex items-center gap-[var(--space-2)]">
                    <Upload className="h-4 w-4 text-[var(--green)]" />
                    <span>Déposer mon attestation d’inscription</span>
                  </h3>

                  {/* Choix de l'établissement */}
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <Combobox
                      label="Établissement concerné :"
                      value={selectedInstId}
                      onChange={(val) => setSelectedInstId(val)}
                      options={[
                        ...institutions.map((i) => ({
                          value: i.id,
                          label: `${i.name} ${i.city ? `(${i.city})` : ""}`,
                        })),
                        { value: "new", label: "+ Autre établissement…" },
                      ]}
                      placeholder="Sélectionne ton établissement…"
                      searchPlaceholder="Rechercher un établissement…"
                    />

                    {selectedInstId === "new" && (
                      <Input
                        placeholder="Nom complet de ton université, institut ou école…"
                        value={customInstName}
                        onChange={(e) => setCustomInstName(e.target.value)}
                        className="mt-[var(--space-2)]"
                        required
                      />
                    )}
                  </div>

                  {/* Fichier */}
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <label className="text-small font-medium text-[var(--text-on-dark)]">
                      Attestation d’inscription (PDF, JPG, PNG — 5 Mo max) :
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={handleFileChange}
                      className="block w-full text-small text-[var(--text-muted-on-dark)] file:mr-4 file:py-2 file:px-4 file:rounded-[var(--radius-full)] file:border-0 file:text-small file:font-semibold file:bg-[var(--green)] file:text-[var(--on-green)] hover:file:bg-[var(--green-hover)] file:cursor-pointer"
                      required
                    />
                    {selectedFile && (
                      <p className="text-xs text-[var(--green)] mt-1 font-medium">
                        ✓ Fichier sélectionné : {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} Mo)
                      </p>
                    )}
                  </div>

                  {/* Case de consentement obligatoire S7 */}
                  <div className="flex items-start gap-[var(--space-2)] pt-[var(--space-1)]">
                    <input
                      id="consent-checkbox"
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-[var(--line)] accent-[var(--green)]"
                      required
                    />
                    <label htmlFor="consent-checkbox" className="text-xs leading-relaxed text-[var(--text-muted-on-dark)] select-none">
                      {fr.account.documentConsentText}
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-[var(--space-3)] mt-[var(--space-2)]">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowUploadForm(false)}
                    >
                      Annuler
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={isSubmittingDoc}
                      disabled={!selectedFile || !consentChecked}
                      className="gap-[var(--space-2)]"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Envoyer pour vérification</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        )}

        {/* Espace Enseignant */}
        {profile.role === "teacher" && (
          <Card>
            <div className="flex flex-col gap-[var(--space-4)]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[var(--line)] pb-[var(--space-3)]">
                <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)]">
                  {fr.account.teacherStatusTitle}
                </h2>
                <Badge type="verified_teacher" />
              </div>

              <p className="text-small text-[var(--text-muted-on-dark)] leading-relaxed">
                Revendiquez votre fiche et chargez votre justificatif d’exercice pour faire certifier vos cours et retirer la bannière d’avertissement.
              </p>

              <div className="p-[var(--space-3)] bg-[var(--black-3)] border border-[var(--line)] rounded-[var(--radius-md)] text-small text-[var(--text-muted-on-dark)]">
                {fr.account.documentConsentText}
              </div>
            </div>
          </Card>
        )}

        {/* Mes avis déposés (Section C) */}
        {profile.role === "student" && (
          <Card>
            <div className="flex flex-col gap-[var(--space-4)]">
              <h2 className="text-lg font-semibold font-display text-[var(--text-on-dark)] border-b border-[var(--line)] pb-[var(--space-3)]">
                {fr.account.reviewsTitle} ({userReviews.length})
              </h2>

              {reviewsLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : userReviews.length === 0 ? (
                <p className="text-small text-[var(--text-muted-on-dark)] py-[var(--space-2)]">
                  {fr.account.reviewsEmpty}
                </p>
              ) : (
                <div className="flex flex-col gap-[var(--space-3)]">
                  {userReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--line)] flex flex-col gap-[var(--space-2)] bg-[var(--black-3)]"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <Link
                          href={`/enseignants/${rev.teacher_id}`}
                          className="font-bold text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4 inline-flex items-center gap-1"
                        >
                          <span>{rev.teacher_name}</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[var(--green)]" />
                        </Link>
                        <div className="flex items-center gap-2">
                          {rev.confidence_level === "verified" ? (
                            <Badge type="verified_review" />
                          ) : rev.confidence_level === "student_verified" ? (
                            <Badge type="verified_student" />
                          ) : (
                            <Badge type="unverified" />
                          )}
                          <StarRating rating={rev.rating} size="sm" />
                        </div>
                      </div>

                      <div className="text-xs text-[var(--text-muted-on-dark)] flex items-center gap-2">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          <span>{rev.course_name}</span>
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(rev.created_at).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <p className="text-small text-[var(--text-on-dark)] line-clamp-2">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}
      </Container>
    </div>
  );
}
