"use client";

import React, { useEffect, useState, use, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import { getTeacherById, TeacherWithDetails } from "@/lib/data/teachers";
import { submitTeacherClaim } from "@/lib/data/verifications";
import { trackEvent } from "@/lib/data/events";
import { fr } from "@/content/fr";
import {
  School,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  Upload,
  User,
  Plus,
  Trash2,
} from "lucide-react";

interface ClaimPageProps {
  params: Promise<{ id: string }>;
}

export default function ClaimTeacherPage({ params }: ClaimPageProps) {
  const { id: teacherId } = use(params);
  const router = useRouter();
  const { user, profile, isLoading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();

  const [teacher, setTeacher] = useState<TeacherWithDetails | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  // Stepper : 1 = Identité, 2 = Déclarations, 3 = Justificatif
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Étape 2 : Déclarations
  const [affiliations, setAffiliations] = useState<
    Array<{ institution_name: string; start_year?: number | null; end_year?: number | null }>
  >([]);
  const [newInstName, setNewInstName] = useState("");
  const [newInstStart, setNewInstStart] = useState("");
  const [newInstEnd, setNewInstEnd] = useState("");

  const [confirmedCourseIds, setConfirmedCourseIds] = useState<string[]>([]);
  const [newCoursesList, setNewCoursesList] = useState<string[]>([]);
  const [newCourseInput, setNewCourseInput] = useState("");

  // Étape 3 : Justificatif
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getTeacherById(teacherId).then((t) => {
      setTeacher(t);
      if (t) {
        // Pré-remplir avec les institutions et cours existants
        setAffiliations(
          t.institutions.map((i) => ({
            institution_name: i.name,
            start_year: i.start_year || new Date().getFullYear(),
            end_year: i.end_year || null,
          }))
        );
        setConfirmedCourseIds(t.courses.map((c) => c.id));
      }
      setDataLoading(false);
    });
  }, [teacherId]);

  if (authLoading || dataLoading) {
    return (
      <Container className="py-12 max-w-2xl">
        <Skeleton className="h-96 w-full" />
      </Container>
    );
  }

  if (!user) {
    router.push(`/connexion?next=/enseignants/${teacherId}/revendiquer`);
    return null;
  }

  if (profile?.role === "student") {
    return (
      <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
        <Container>
          <div className="max-w-[560px] mx-auto">
            <Card className="flex flex-col gap-[var(--space-4)] border-[var(--error)]">
              <div className="flex items-center gap-[var(--space-2)] text-[var(--error)]">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <h1 className="text-lg font-semibold font-display">Accès réservé aux enseignants</h1>
              </div>
              <p className="text-small text-[var(--text-muted-on-dark)]">
                La revendication de fiche est strictement réservée aux enseignants. Vous êtes actuellement connecté avec un compte étudiant ({user.email}).
              </p>
              <Link href={`/enseignants/${teacherId}`}>
                <Button variant="secondary" className="w-full">
                  Retour à la fiche
                </Button>
              </Link>
            </Card>
          </div>
        </Container>
      </div>
    );
  }

  if (!teacher) {
    return (
      <Container className="py-12 max-w-xl text-center">
        <Card className="py-12">
          <h1 className="text-xl font-bold font-display">Enseignant introuvable</h1>
          <Link href="/recherche" className="inline-block mt-4">
            <Button variant="primary">Retourner à la recherche</Button>
          </Link>
        </Card>
      </Container>
    );
  }

  // Fichier justificatif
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

  // Ajout d'affiliation à l'étape 2
  const handleAddAffiliation = () => {
    if (!newInstName.trim()) return;
    setAffiliations((prev) => [
      ...prev,
      {
        institution_name: newInstName.trim(),
        start_year: newInstStart ? parseInt(newInstStart, 10) : null,
        end_year: newInstEnd ? parseInt(newInstEnd, 10) : null,
      },
    ]);
    setNewInstName("");
    setNewInstStart("");
    setNewInstEnd("");
  };

  const handleRemoveAffiliation = (index: number) => {
    setAffiliations((prev) => prev.filter((_, i) => i !== index));
  };

  // Ajout d'un nouveau cours à l'étape 2
  const handleAddNewCourse = () => {
    if (!newCourseInput.trim()) return;
    setNewCoursesList((prev) => [...prev, newCourseInput.trim()]);
    setNewCourseInput("");
  };

  // Validation et soumission finale
  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toastError("Veuillez sélectionner un fichier justificatif.");
      return;
    }
    if (!consentChecked) {
      toastError("Veuillez cocher la case de consentement pour poursuivre.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitTeacherClaim({
        userId: user.id,
        userName: profile?.full_name || teacher.full_name,
        userEmail: user.email,
        teacherId,
        file: selectedFile,
        declaredAffiliations: affiliations,
        confirmedCourses: confirmedCourseIds,
        newCourses: newCoursesList,
      });

      if (res.error) {
        toastError(res.error);
        setIsSubmitting(false);
        return;
      }

      trackEvent("document_envoye", {
        type: "teacher_identity",
        teacherId,
        teacherName: teacher.full_name,
        userId: user.id,
      });

      success("Votre demande de revendication a été envoyée pour vérification.");
      router.push(`/enseignants/${teacherId}`);
    } catch (err: any) {
      toastError(err.message || fr.common.error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container>
        <div className="max-w-[560px] mx-auto flex flex-col gap-[var(--space-6)]">
          {/* Navigation retour */}
          <Link
            href={`/enseignants/${teacherId}`}
            className="inline-flex items-center gap-[var(--space-2)] text-small text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] hover:underline decoration-[var(--green)] underline-offset-4"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--green)]" />
            <span>Retour à la fiche de {teacher.full_name}</span>
          </Link>

          {/* Indicateur de progression (Stepper en 3 étapes) */}
          <div className="flex flex-col gap-[var(--space-2)]">
            <div className="flex items-center justify-between text-small font-semibold">
              <span className={step >= 1 ? "text-[var(--green)]" : "text-[var(--text-muted-on-dark)]"}>
                1. Identité
              </span>
              <span className="text-[var(--line)]">• • •</span>
              <span className={step >= 2 ? "text-[var(--green)]" : "text-[var(--text-muted-on-dark)]"}>
                2. Déclarations
              </span>
              <span className="text-[var(--line)]">• • •</span>
              <span className={step === 3 ? "text-[var(--green)]" : "text-[var(--text-muted-on-dark)]"}>
                3. Justificatif
              </span>
            </div>

            <div className="w-full h-2 bg-[var(--black-3)] rounded-[var(--radius-full)] overflow-hidden">
              <div
                className="h-full bg-[var(--green)] transition-all duration-[var(--dur-base)]"
                style={{ width: step === 1 ? "33%" : step === 2 ? "66%" : "100%" }}
              />
            </div>
          </div>

          {/* Étape 1 : Identité */}
          {step === 1 && (
            <Card className="flex flex-col gap-[var(--space-6)]">
              <div className="flex items-center gap-[var(--space-3)] border-b border-[var(--line)] pb-[var(--space-4)]">
                <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-bold font-display text-[var(--text-on-dark)]">
                    Étape 1 : Confirmez votre identité
                  </h1>
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Assurez-vous qu’il s’agit bien de votre profil d’enseignant.
                  </p>
                </div>
              </div>

              <div className="p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border border-[var(--line)] flex flex-col gap-[var(--space-2)]">
                <div className="text-small text-[var(--text-muted-on-dark)]">Fiche sélectionnée :</div>
                <div className="text-lg font-bold font-display text-[var(--text-on-dark)]">
                  {teacher.full_name}
                </div>
                <div className="text-small text-[var(--text-muted-on-dark)]">
                  Établissements : {teacher.institutions.map((i) => i.name).join(", ") || "Non spécifié"}
                </div>
                <div className="mt-1">
                  {teacher.status === "verified" ? (
                    <Badge type="verified_teacher" />
                  ) : (
                    <Badge type="unverified" />
                  )}
                </div>
              </div>

              <div className="text-small text-[var(--text-on-dark)] leading-relaxed">
                En revendiquant cette fiche, vous déclarez sur l’honneur être la personne physique désignée par cette fiche. À l’issue de la vérification de votre justificatif d’exercice par l’administrateur, cette fiche sera liée de manière exclusive à votre compte enseignant.
              </div>

              <div className="flex justify-end">
                <Button variant="primary" onClick={() => setStep(2)}>
                  Continuer vers mes déclarations →
                </Button>
              </div>
            </Card>
          )}

          {/* Étape 2 : Déclarations (Établissements & Cours) */}
          {step === 2 && (
            <Card className="flex flex-col gap-[var(--space-6)]">
              <div className="flex items-center gap-[var(--space-3)] border-b border-[var(--line)] pb-[var(--space-4)]">
                <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                  <School className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-bold font-display text-[var(--text-on-dark)]">
                    Étape 2 : Déclarez vos établissements et vos cours
                  </h1>
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Confirmez les informations existantes et ajoutez vos cours officiels.
                  </p>
                </div>
              </div>

              {/* Section Établissements */}
              <div className="flex flex-col gap-[var(--space-3)]">
                <h2 className="text-base font-semibold text-[var(--text-on-dark)] flex items-center gap-2">
                  <School className="h-4 w-4 text-[var(--green)]" />
                  <span>Mes établissements (actuels et passés)</span>
                </h2>

                <div className="flex flex-col gap-2">
                  {affiliations.map((aff, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--black-3)] text-small"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-on-dark)]">
                          {aff.institution_name}
                        </span>
                        {(aff.start_year || aff.end_year) && (
                          <span className="text-[var(--text-muted-on-dark)] ml-2 text-xs">
                            ({aff.start_year || "?"} — {aff.end_year ? aff.end_year : "en poste"})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAffiliation(idx)}
                        className="text-[var(--error)] hover:opacity-70 p-1"
                        aria-label="Supprimer cet établissement"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Ajout d'établissement */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-[var(--space-3)] bg-[var(--black-3)] border border-[var(--line)] rounded-[var(--radius-md)]">
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="Nom d’un autre établissement…"
                      value={newInstName}
                      onChange={(e) => setNewInstName(e.target.value)}
                      className="h-10 text-small"
                    />
                  </div>
                  <Input
                    type="number"
                    placeholder="Année début (ex. 2018)"
                    value={newInstStart}
                    onChange={(e) => setNewInstStart(e.target.value)}
                    className="h-10 text-small"
                  />
                  <Input
                    type="number"
                    placeholder="Année fin (vide = en poste)"
                    value={newInstEnd}
                    onChange={(e) => setNewInstEnd(e.target.value)}
                    className="h-10 text-small"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleAddAffiliation}
                    disabled={!newInstName.trim()}
                    className="min-h-[40px] text-small"
                  >
                    Ajouter
                  </Button>
                </div>
              </div>

              {/* Section Cours */}
              <div className="flex flex-col gap-[var(--space-3)] border-t border-[var(--line)] pt-[var(--space-4)]">
                <h2 className="text-base font-semibold text-[var(--text-on-dark)] flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[var(--green)]" />
                  <span>Mes cours enseignés</span>
                </h2>

                {teacher.courses.length > 0 && (
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <span className="text-xs text-[var(--text-muted-on-dark)] font-medium">
                      Cours créés par des étudiants (cochez ceux que vous confirmez) :
                    </span>
                    {teacher.courses.map((course) => {
                      const isChecked = confirmedCourseIds.includes(course.id);
                      return (
                        <label
                          key={course.id}
                          className="flex items-center gap-[var(--space-2)] p-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--black-3)] text-small cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setConfirmedCourseIds((prev) => [...prev, course.id]);
                              } else {
                                setConfirmedCourseIds((prev) => prev.filter((id) => id !== course.id));
                              }
                            }}
                            className="h-4 w-4 rounded border-[var(--line)] accent-[var(--green)]"
                          />
                          <span className="font-medium text-[var(--text-on-dark)]">{course.name}</span>
                          {isChecked && (
                            <span className="text-xs text-[var(--green)] ml-auto font-medium">
                              ✓ Confirmé
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Nouveaux cours déclarés */}
                {newCoursesList.length > 0 && (
                  <div className="flex flex-col gap-2 mt-2">
                    <span className="text-xs text-[var(--text-muted-on-dark)] font-medium">
                      Nouveaux cours officiels déclarés :
                    </span>
                    {newCoursesList.map((cName, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-[var(--radius-sm)] bg-[var(--black-3)] border border-[var(--line)] text-small"
                      >
                        <span className="font-medium text-[var(--text-on-dark)]">{cName}</span>
                        <button
                          type="button"
                          onClick={() => setNewCoursesList((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[var(--error)] p-1 hover:opacity-70"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Ajouter un nouveau cours */}
                <div className="flex items-center gap-2 mt-1">
                  <Input
                    placeholder="Intitulé officiel d’un cours…"
                    value={newCourseInput}
                    onChange={(e) => setNewCourseInput(e.target.value)}
                    className="h-10 text-small flex-1"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleAddNewCourse}
                    disabled={!newCourseInput.trim()}
                    className="min-h-[44px] text-small shrink-0"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Ajouter un cours
                  </Button>
                </div>
              </div>

              <div className="flex justify-between items-center border-t border-[var(--line)] pt-[var(--space-4)]">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  ← Étape précédente
                </Button>
                <Button variant="primary" onClick={() => setStep(3)}>
                  Passer au justificatif →
                </Button>
              </div>
            </Card>
          )}

          {/* Étape 3 : Justificatif d'identité et d'exercice */}
          {step === 3 && (
            <Card>
              <form onSubmit={handleFinalSubmit} className="flex flex-col gap-[var(--space-6)]">
                <div className="flex items-center gap-[var(--space-3)] border-b border-[var(--line)] pb-[var(--space-4)]">
                  <div className="w-10 h-10 rounded-full bg-[var(--black-3)] border border-[var(--line)] flex items-center justify-center text-[var(--green)] shrink-0">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-xl md:text-2xl font-bold font-display text-[var(--text-on-dark)]">
                      Étape 3 : Justificatif professionnel
                    </h1>
                    <p className="text-small text-[var(--text-muted-on-dark)]">
                      Document attestant de votre identité et de votre statut d’enseignant.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-[var(--space-2)]">
                  <label className="text-small font-semibold text-[var(--text-on-dark)]">
                    Document justificatif (fiche de paie récente, carte professionnelle, attestation d’employeur…) :
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={handleFileChange}
                    className="block w-full text-small text-[var(--text-muted-on-dark)] file:mr-4 file:py-2 file:px-4 file:rounded-[var(--radius-full)] file:border-0 file:text-small file:font-semibold file:bg-[var(--green)] file:text-[var(--on-green)] hover:file:bg-[var(--green-hover)] file:cursor-pointer"
                    required
                  />
                  <p className="text-xs text-[var(--text-muted-on-dark)]">
                    Formats acceptés : PDF, JPG, PNG. Taille maximale : 5 Mo.
                  </p>
                  {selectedFile && (
                    <p className="text-xs text-[var(--green)] font-medium">
                      ✓ Document prêt : {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} Mo)
                    </p>
                  )}
                </div>

                {/* Case de consentement obligatoire S7 */}
                <div className="flex items-start gap-[var(--space-2)] p-[var(--space-3)] bg-[var(--black-3)] border border-[var(--line)] rounded-[var(--radius-md)]">
                  <input
                    id="consent-teacher"
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[var(--line)] accent-[var(--green)]"
                    required
                  />
                  <label htmlFor="consent-teacher" className="text-xs leading-relaxed text-[var(--text-muted-on-dark)] select-none">
                    {fr.account.documentConsentText}
                  </label>
                </div>

                <div className="flex justify-between items-center border-t border-[var(--line)] pt-[var(--space-4)]">
                  <Button type="button" variant="ghost" onClick={() => setStep(2)}>
                    ← Étape précédente
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    disabled={!selectedFile || !consentChecked}
                    className="gap-[var(--space-2)]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Transmettre ma demande de revendication</span>
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </Container>
    </div>
  );
}
