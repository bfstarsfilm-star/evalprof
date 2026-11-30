"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/ui/toast";
import {
  findSimilarTeachers,
  createTeacher,
  getInstitutions,
  TeacherWithDetails,
} from "@/lib/data/teachers";
import { trackEvent } from "@/lib/data/events";
import { Institution } from "@/types/database";
import { fr } from "@/content/fr";
import { PlusCircle, AlertCircle, School, ExternalLink, BookOpen, Check } from "lucide-react";

function NewTeacherForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialName = searchParams.get("nom") || searchParams.get("name") || "";
  const { user, profile, isLoading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();

  const [fullName, setFullName] = useState(initialName);
  const [similarTeachers, setSimilarTeachers] = useState<TeacherWithDetails[]>([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);

  // Établissement
  const [institutionsList, setInstitutionsList] = useState<Institution[]>([]);
  const [selectedInstId, setSelectedInstId] = useState<string>("new");
  const [institutionName, setInstitutionName] = useState("");
  const [institutionCountry, setInstitutionCountry] = useState("");
  const [institutionCity, setInstitutionCity] = useState("");

  // Premier cours
  const [firstCourseName, setFirstCourseName] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Charger les institutions existantes
  useEffect(() => {
    getInstitutions().then((data) => {
      setInstitutionsList(data);
      if (data.length > 0) {
        setSelectedInstId(data[0].id);
        setInstitutionName(data[0].name);
        setInstitutionCountry(data[0].country || "");
        setInstitutionCity(data[0].city || "");
      }
    });
  }, []);

  // Détection anti-doublon après saisie du nom (avec debounce de 300 ms)
  useEffect(() => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setSimilarTeachers([]);
      return;
    }

    setIsCheckingDuplicates(true);
    const handler = setTimeout(() => {
      findSimilarTeachers(fullName).then((matches) => {
        setSimilarTeachers(matches);
        setIsCheckingDuplicates(false);
      });
    }, 300);

    return () => clearTimeout(handler);
  }, [fullName]);

  // Si choix d'un établissement existant
  const handleSelectInstitution = (id: string) => {
    setSelectedInstId(id);
    if (id === "new") {
      setInstitutionName("");
      setInstitutionCountry("");
      setInstitutionCity("");
    } else {
      const found = institutionsList.find((i) => i.id === id);
      if (found) {
        setInstitutionName(found.name);
        setInstitutionCountry(found.country || "");
        setInstitutionCity(found.city || "");
      }
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Veuillez renseigner le nom complet de l’enseignant.";
    if (!institutionName.trim()) errs.institutionName = "Veuillez renseigner le nom de l’établissement.";
    if (!firstCourseName.trim()) errs.firstCourseName = "Veuillez renseigner un premier cours enseigné.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !user || !profile) return;

    setIsSubmitting(true);
    try {
      const res = await createTeacher({
        fullName: fullName.trim(),
        institutionName: institutionName.trim(),
        institutionCountry: institutionCountry.trim() || undefined,
        institutionCity: institutionCity.trim() || undefined,
        firstCourseName: firstCourseName.trim(),
        creatorId: user.id,
        creatorRole: profile.role,
      });

      if (res.error) {
        toastError(res.error);
        setIsSubmitting(false);
        return;
      }

      trackEvent("fiche_creee", {
        teacherId: res.teacher.id,
        fullName: res.teacher.full_name,
        creatorRole: profile.role,
      });

      success("La fiche de l’enseignant a été créée avec succès.");
      router.push(`/enseignants/${res.teacher.id}`);
    } catch (err: any) {
      toastError(err.message || fr.common.error);
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="bg-[var(--black)] py-[var(--space-12)] md:py-[var(--space-16)]">
      <Container>
        <div className="max-w-[560px] mx-auto flex flex-col gap-[var(--space-6)]">
          <div className="flex flex-col gap-[var(--space-2)]">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-[var(--text-on-dark)]">
              {fr.teachers.newTitle}
            </h1>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              {profile?.role === "teacher"
                ? "Créez votre propre fiche d’enseignant (statut en attente de vérification)."
                : "Créez la fiche d’un enseignant pour pouvoir déposer le premier avis."}
            </p>
          </div>

          <Card>
            <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-6)]">
              {/* Nom complet */}
              <div className="flex flex-col gap-[var(--space-2)]">
                <Input
                  label="Nom complet de l’enseignant"
                  placeholder="Ex. : Dr Ouédraogo Salif"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={errors.fullName}
                  required
                />

                {/* Contrôle anti-doublon en direct */}
                {similarTeachers.length > 0 && (
                  <div
                    role="region"
                    aria-label="Fiches similaires trouvées"
                    className="p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-3)] border-l-4 border-[var(--white)] flex flex-col gap-[var(--space-2)]"
                  >
                    <div className="flex items-center gap-[var(--space-2)] text-small font-semibold text-[var(--white)]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>Cette personne figure-t-elle déjà dans la liste ?</span>
                    </div>
                    <div className="flex flex-col gap-[var(--space-2)] mt-1">
                      {similarTeachers.map((st) => (
                        <Link
                          key={st.id}
                          href={`/enseignants/${st.id}`}
                          target="_blank"
                          className="flex items-center justify-between gap-[var(--space-2)] p-[var(--space-2)] rounded-[var(--radius-sm)] bg-[var(--black-2)] border border-[var(--line)] text-small hover:border-[var(--green)] transition-colors"
                        >
                          <div className="flex items-center gap-[var(--space-2)] min-w-0">
                            <span className="font-semibold text-[var(--text-on-dark)] truncate">
                              {st.full_name}
                            </span>
                            <span className="text-[var(--text-muted-on-dark)] truncate">
                              ({st.institutions.map((i) => i.name).join(", ") || "Établissement inconnu"})
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[var(--green)] font-medium text-xs shrink-0">
                            <span>Voir la fiche</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Établissement d'exercice */}
              <div className="flex flex-col gap-[var(--space-3)] border-t border-[var(--line)] pt-[var(--space-4)]">
                <label className="text-small font-semibold text-[var(--text-on-dark)] flex items-center gap-[var(--space-2)]">
                  <School className="h-4 w-4 text-[var(--green)]" />
                  <span>Établissement de rattachement</span>
                </label>

                {institutionsList.length > 0 && (
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <Combobox
                      label="Choisir un établissement existant ou en créer un nouveau :"
                      value={selectedInstId}
                      onChange={(val) => handleSelectInstitution(val)}
                      options={[
                        ...institutionsList.map((inst) => ({
                          value: inst.id,
                          label: `${inst.name} ${inst.city ? `(${inst.city})` : ""}`,
                        })),
                        { value: "new", label: "+ Ajouter un nouvel établissement…" },
                      ]}
                      placeholder="Sélectionner un établissement…"
                      searchPlaceholder="Rechercher un établissement…"
                    />
                  </div>
                )}

                {selectedInstId === "new" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-3)] p-[var(--space-4)] bg-[var(--black-3)] border border-[var(--line)] rounded-[var(--radius-md)]">
                    <div className="sm:col-span-2">
                      <Input
                        label="Nom de l’établissement"
                        placeholder="Ex. : Université Joseph Ki-Zerbo, 2iE, IPERMIC"
                        value={institutionName}
                        onChange={(e) => setInstitutionName(e.target.value)}
                        error={errors.institutionName}
                        required
                      />
                    </div>
                    <Input
                      label="Pays"
                      placeholder="Ex. : Burkina Faso"
                      value={institutionCountry}
                      onChange={(e) => setInstitutionCountry(e.target.value)}
                    />
                    <Input
                      label="Ville"
                      placeholder="Ex. : Ouagadougou, Bobo-Dioulasso"
                      value={institutionCity}
                      onChange={(e) => setInstitutionCity(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* Premier cours enseigné */}
              <div className="flex flex-col gap-[var(--space-3)] border-t border-[var(--line)] pt-[var(--space-4)]">
                <label className="text-small font-semibold text-[var(--text-on-dark)] flex items-center gap-[var(--space-2)]">
                  <BookOpen className="h-4 w-4 text-[var(--green)]" />
                  <span>Premier cours enseigné</span>
                </label>
                <Input
                  placeholder="Ex. : Journalisme numérique, Relations presse, Marketing…"
                  value={firstCourseName}
                  onChange={(e) => setFirstCourseName(e.target.value)}
                  error={errors.firstCourseName}
                  helperText="D’autres cours pourront être ajoutés ultérieurement par les étudiants ou l’enseignant."
                  required
                />
              </div>

              <div className="flex justify-end pt-[var(--space-2)]">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  Créer la fiche de l’enseignant
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </Container>
    </div>
  );
}

export default function NewTeacherPage() {
  return (
    <Suspense fallback={<Container className="py-12"><Skeleton className="h-96 w-full" /></Container>}>
      <NewTeacherForm />
    </Suspense>
  );
}
