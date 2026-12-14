"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WarningBanner } from "@/components/ui/warning-banner";
import { useToast } from "@/components/ui/toast";
import { ComingSoonModal } from "@/components/ui/coming-soon-modal";
import {
  getAllVerificationRequests,
  approveVerificationRequest,
  rejectVerificationRequest,
  VerificationRequestWithDetails,
} from "@/lib/data/verifications";
import {
  searchTeachers,
  TeacherWithDetails,
  resetDemoData,
} from "@/lib/data/teachers";
import {
  getEvents,
  getReviewFunnelMetrics,
  AnalyticsEvent,
} from "@/lib/data/events";
import { getWaitlistEntries, WaitlistEntry } from "@/lib/data/waitlist";
import { fr } from "@/content/fr";
import {
  Users,
  School,
  MessageSquare,
  Clock,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  FileText,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Eye,
  AlertTriangle,
  History,
  Activity,
} from "lucide-react";

interface AdminDashboardProps {
  adminEmail: string;
}

export function AdminDashboard({ adminEmail }: AdminDashboardProps) {
  const { success, error: toastError, info } = useToast();

  const [activeTab, setActiveTab] = useState<
    "queue" | "history" | "teachers" | "analytics"
  >("queue");
  const [requests, setRequests] = useState<VerificationRequestWithDetails[]>([]);
  const [teachers, setTeachers] = useState<TeacherWithDetails[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [totalReviewsCount, setTotalReviewsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filtre statut enseignants
  const [teacherStatusFilter, setTeacherStatusFilter] = useState<
    "all" | "unclaimed" | "pending" | "verified"
  >("all");

  // Modal d'examen de demande
  const [selectedRequest, setSelectedRequest] =
    useState<VerificationRequestWithDetails | null>(null);
  const [adminNote, setAdminNote] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [examError, setExamError] = useState<string | null>(null);

  // Modal Bientôt disponible
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);

  // Chargement des données d'administration
  const loadData = async () => {
    setIsLoading(true);
    try {
      const allReqs = await getAllVerificationRequests();
      setRequests(allReqs);

      const allTeachers = await searchTeachers("");
      setTeachers(allTeachers);

      // Calcul du total des avis
      const totalReviews = allTeachers.reduce(
        (sum, t) => sum + (t.totalReviews || 0),
        0
      );
      setTotalReviewsCount(totalReviews);

      setEvents(getEvents());
      setWaitlist(getWaitlistEntries());
    } catch (err) {
      console.error("Erreur de chargement admin:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pendingRequests = requests.filter((r) => r.status === "pending");
  const processedRequests = requests.filter((r) => r.status !== "pending");

  // Réinitialisation des données de démo
  const handleResetDemo = () => {
    if (
      confirm(
        "Voulez-vous réinitialiser toutes les données de démonstration à leur état initial ? Les modifications et documents soumis seront réinitialisés."
      )
    ) {
      resetDemoData();
      loadData();
      success("Données de démonstration réinitialisées avec succès.");
    }
  };

  // Ouverture de l'examen d'un dossier
  const handleOpenExam = (req: VerificationRequestWithDetails) => {
    setSelectedRequest(req);
    setAdminNote(req.admin_note || "");
    setExamError(null);
  };

  // Approbation d'un dossier
  const handleApprove = async () => {
    if (!selectedRequest) return;
    setIsProcessing(true);
    setExamError(null);

    const res = await approveVerificationRequest(selectedRequest.id, adminNote);
    setIsProcessing(false);

    if (res.success) {
      success(
        selectedRequest.type === "teacher_identity"
          ? "La fiche de l’enseignant a été validée et certifiée avec succès."
          : "L’inscription de l’étudiant a été validée avec succès."
      );
      setSelectedRequest(null);
      await loadData();
    } else {
      setExamError(res.error || fr.common.error);
    }
  };

  // Refus d'un dossier
  const handleReject = async () => {
    if (!selectedRequest) return;
    if (!adminNote.trim()) {
      setExamError("Le refus exige obligatoirement une note motivée pour l’utilisateur.");
      return;
    }

    setIsProcessing(true);
    setExamError(null);

    const res = await rejectVerificationRequest(selectedRequest.id, adminNote);
    setIsProcessing(false);

    if (res.success) {
      info("La demande de vérification a été rejetée.");
      setSelectedRequest(null);
      await loadData();
    } else {
      setExamError(res.error || fr.common.error);
    }
  };

  const filteredTeachers = teachers.filter((t) => {
    if (teacherStatusFilter === "all") return true;
    return t.status === teacherStatusFilter;
  });

  return (
    <div className="py-[var(--space-8)] md:py-[var(--space-12)]">
      <Container className="max-w-5xl flex flex-col gap-[var(--space-8)]">
        {/* En-tête admin */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-4)]">
          <div>
            <div className="inline-flex items-center gap-[var(--space-2)] mb-[var(--space-1)]">
              <span className="text-[0.75rem] font-bold uppercase tracking-wider px-[var(--space-2)] py-[var(--space-1)] rounded bg-[var(--green)] text-[var(--on-green)]">
                Console d’administration
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-bold">
              {fr.admin.title}
            </h1>
            <p className="text-small text-[var(--text-muted-on-dark)]">
              Connecté en tant que <span className="font-semibold">{adminEmail}</span>
            </p>
          </div>

          <div className="flex items-center gap-[var(--space-2)]">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetDemo}
              className="text-small flex items-center gap-[var(--space-2)]"
            >
              <RotateCcw className="h-4 w-4" />
              Réinitialiser les données de démo
            </Button>
          </div>
        </div>

        {/* Compteurs de la vue d'ensemble */}
        <div>
          <h2 className="text-lg font-semibold font-display mb-[var(--space-3)]">
            {fr.admin.overviewTitle}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-[var(--space-4)]">
            <Card className="flex flex-col gap-[var(--space-2)] p-[var(--space-4)]">
              <div className="flex items-center justify-between text-[var(--text-muted-on-dark)]">
                <span className="text-small">{fr.admin.usersCount}</span>
                <Users className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold font-display tabular-nums">3</div>
            </Card>

            <Card className="flex flex-col gap-[var(--space-2)] p-[var(--space-4)]">
              <div className="flex items-center justify-between text-[var(--text-muted-on-dark)]">
                <span className="text-small">{fr.admin.teachersCount}</span>
                <School className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold font-display tabular-nums">
                {teachers.length}
              </div>
            </Card>

            <Card className="flex flex-col gap-[var(--space-2)] p-[var(--space-4)]">
              <div className="flex items-center justify-between text-[var(--text-muted-on-dark)]">
                <span className="text-small">{fr.admin.reviewsCount}</span>
                <MessageSquare className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold font-display tabular-nums">
                {totalReviewsCount}
              </div>
            </Card>

            <Card className="flex flex-col gap-[var(--space-2)] p-[var(--space-4)] border-[var(--green)] bg-[var(--black-2)]">
              <div className="flex items-center justify-between text-[var(--green)]">
                <span className="text-small font-semibold">
                  {fr.admin.pendingRequests}
                </span>
                <Clock className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold font-display tabular-nums text-[var(--green)]">
                {pendingRequests.length}
              </div>
            </Card>
          </div>
        </div>

        {/* Onglets de navigation */}
        <div className="flex items-center gap-[var(--space-2)] border-b border-[var(--line)] overflow-x-auto pb-[var(--space-1)]">
          <button
            onClick={() => setActiveTab("queue")}
            className={`px-[var(--space-4)] py-[var(--space-2)] font-semibold text-small rounded-t-[var(--radius-md)] border-b-2 transition-colors flex items-center gap-[var(--space-2)] whitespace-nowrap ${
              activeTab === "queue"
                ? "border-[var(--green)] text-[var(--green)] bg-[var(--black-2)]"
                : "border-transparent text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>File de vérification</span>
            {pendingRequests.length > 0 && (
              <span className="px-[var(--space-2)] py-[1px] text-[0.75rem] font-bold rounded-full bg-[var(--green)] text-[var(--on-green)]">
                {pendingRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`px-[var(--space-4)] py-[var(--space-2)] font-semibold text-small rounded-t-[var(--radius-md)] border-b-2 transition-colors flex items-center gap-[var(--space-2)] whitespace-nowrap ${
              activeTab === "history"
                ? "border-[var(--green)] text-[var(--green)] bg-[var(--black-2)]"
                : "border-transparent text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Historique traité</span>
            <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
              ({processedRequests.length})
            </span>
          </button>

          <button
            onClick={() => setActiveTab("teachers")}
            className={`px-[var(--space-4)] py-[var(--space-2)] font-semibold text-small rounded-t-[var(--radius-md)] border-b-2 transition-colors flex items-center gap-[var(--space-2)] whitespace-nowrap ${
              activeTab === "teachers"
                ? "border-[var(--green)] text-[var(--green)] bg-[var(--black-2)]"
                : "border-transparent text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
            }`}
          >
            <School className="h-4 w-4" />
            <span>Fiches enseignants</span>
            <span className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
              ({teachers.length})
            </span>
          </button>

          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-[var(--space-4)] py-[var(--space-2)] font-semibold text-small rounded-t-[var(--radius-md)] border-b-2 transition-colors flex items-center gap-[var(--space-2)] whitespace-nowrap ${
              activeTab === "analytics"
                ? "border-[var(--green)] text-[var(--green)] bg-[var(--black-2)]"
                : "border-transparent text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)]"
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>Événements & Intérêts</span>
          </button>
        </div>

        {/* CONTENU ONGLET 1 : FILE DE VÉRIFICATION */}
        {activeTab === "queue" && (
          <Card className="flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold font-display">
                  {fr.admin.queueTitle}
                </h2>
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  Demandes en attente, triées de la plus ancienne à la plus récente.
                </p>
              </div>
              <Badge type="unverified" label={`${pendingRequests.length} en attente`} />
            </div>

            {pendingRequests.length === 0 ? (
              <div className="py-[var(--space-8)] text-center flex flex-col items-center gap-[var(--space-2)]">
                <CheckCircle2 className="h-8 w-8 text-[var(--green)]" />
                <p className="font-semibold text-[var(--text-on-dark)]">
                  {fr.admin.noPendingRequests}
                </p>
                <p className="text-small text-[var(--text-muted-on-dark)] max-w-sm">
                  Toutes les attestations étudiantes et revendications de professeurs ont
                  été traitées.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-small border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[var(--text-muted-on-dark)]">
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Date
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Type
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Demandeur
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Cible / Établissement
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {pendingRequests.map((req) => (
                      <tr
                        key={req.id}
                        className="hover:bg-[rgba(20,32,46,0.01)] transition-colors"
                      >
                        <td className="py-[var(--space-3)] px-[var(--space-2)] tabular-nums text-[var(--text-muted-on-dark)]">
                          {new Date(req.created_at).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)]">
                          {req.type === "teacher_identity" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[0.75rem] font-bold bg-[var(--black-3)] text-[var(--white)] border border-[var(--white)]">
                              Enseignant
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[0.75rem] font-bold bg-[var(--black-3)] text-[var(--green)]">
                              Étudiant
                            </span>
                          )}
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)]">
                          <div className="font-semibold">{req.user_name}</div>
                          <div className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                            {req.user_email}
                          </div>
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)]">
                          <div className="flex flex-col gap-1">
                            {req.type === "teacher_identity" && (
                              <span className="font-semibold text-[var(--text-on-dark)]">
                                {req.teacher_name}
                              </span>
                            )}
                            <span className="text-[var(--text-muted-on-dark)]">
                              {req.institution_name || "Non spécifié"}
                            </span>
                            {req.has_duplicate_claim && (
                              <span className="inline-flex items-center gap-1 text-[0.75rem] text-[var(--error)] font-bold">
                                <AlertTriangle className="h-3 w-3" />
                                Revendication en doublon
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)] text-right">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenExam(req)}
                            className="flex items-center gap-[var(--space-1)]"
                          >
                            <Eye className="h-4 w-4" />
                            Examiner
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* CONTENU ONGLET 2 : HISTORIQUE TRAITÉ */}
        {activeTab === "history" && (
          <Card className="flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
            <h2 className="text-lg font-semibold font-display">
              Historique des dossiers examinés
            </h2>
            {processedRequests.length === 0 ? (
              <p className="text-small text-[var(--text-muted-on-dark)] py-[var(--space-4)] text-center">
                Aucun dossier n’a encore été traité.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-small border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[var(--text-muted-on-dark)]">
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Traité le
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Type
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Demandeur
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Statut
                      </th>
                      <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                        Motif / Note d’administration
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {processedRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="py-[var(--space-3)] px-[var(--space-2)] tabular-nums text-[var(--text-muted-on-dark)]">
                          {req.reviewed_at
                            ? new Date(req.reviewed_at).toLocaleDateString("fr-FR", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "-"}
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)] font-medium">
                          {req.type === "teacher_identity"
                            ? "Revendication prof."
                            : "Inscription étu."}
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)]">
                          <span className="font-semibold">{req.user_name}</span>
                          <span className="block text-[0.75rem] text-[var(--text-muted-on-dark)]">
                            {req.user_email}
                          </span>
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)]">
                          {req.status === "approved" ? (
                            <span className="inline-flex items-center gap-1 text-[var(--green)] font-semibold text-[0.75rem] bg-[var(--black-3)] px-2 py-0.5 rounded">
                              <CheckCircle2 className="h-3 w-3" />
                              Validé
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[var(--error)] font-semibold text-[0.75rem] bg-[var(--error-bg)] px-2 py-0.5 rounded">
                              <XCircle className="h-3 w-3" />
                              Refusé
                            </span>
                          )}
                        </td>
                        <td className="py-[var(--space-3)] px-[var(--space-2)] text-[var(--text-muted-on-dark)] italic">
                          {req.admin_note || "Aucune note saisie."}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* CONTENU ONGLET 3 : FICHES ENSEIGNANTS */}
        {activeTab === "teachers" && (
          <Card className="flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-3)]">
              <div>
                <h2 className="text-lg font-semibold font-display">
                  Gestion des fiches d’enseignants
                </h2>
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  Surveillance du statut des fiches et du recoupement des avis.
                </p>
              </div>

              {/* Filtres de statut */}
              <div className="flex items-center gap-[var(--space-1)] p-1 rounded-lg bg-[var(--black)] border border-[var(--line)] text-small">
                <button
                  onClick={() => setTeacherStatusFilter("all")}
                  className={`px-3 py-1 rounded font-medium text-[0.8125rem] transition-colors ${
                    teacherStatusFilter === "all"
                      ? "bg-[var(--black-2)] shadow-1 text-[var(--text-on-dark)] font-semibold"
                      : "text-[var(--text-muted-on-dark)]"
                  }`}
                >
                  Tous ({teachers.length})
                </button>
                <button
                  onClick={() => setTeacherStatusFilter("unclaimed")}
                  className={`px-3 py-1 rounded font-medium text-[0.8125rem] transition-colors ${
                    teacherStatusFilter === "unclaimed"
                      ? "bg-[var(--black-2)] shadow-1 text-[var(--white)] font-semibold"
                      : "text-[var(--text-muted-on-dark)]"
                  }`}
                >
                  Non revendiquées
                </button>
                <button
                  onClick={() => setTeacherStatusFilter("pending")}
                  className={`px-3 py-1 rounded font-medium text-[0.8125rem] transition-colors ${
                    teacherStatusFilter === "pending"
                      ? "bg-[var(--black-2)] shadow-1 text-[var(--green)] font-semibold"
                      : "text-[var(--text-muted-on-dark)]"
                  }`}
                >
                  En attente
                </button>
                <button
                  onClick={() => setTeacherStatusFilter("verified")}
                  className={`px-3 py-1 rounded font-medium text-[0.8125rem] transition-colors ${
                    teacherStatusFilter === "verified"
                      ? "bg-[var(--black-2)] shadow-1 text-[var(--green)] font-semibold"
                      : "text-[var(--text-muted-on-dark)]"
                  }`}
                >
                  Vérifiées
                </button>
              </div>
            </div>

            <div className="overflow-x-auto mt-[var(--space-2)]">
              <table className="w-full text-left text-small border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[var(--text-muted-on-dark)]">
                    <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                      Enseignant
                    </th>
                    <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                      Statut de la fiche
                    </th>
                    <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                      Établissement principal
                    </th>
                    <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold">
                      Cours / Avis
                    </th>
                    <th className="py-[var(--space-3)] px-[var(--space-2)] font-semibold text-right">
                      Fiche publique
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filteredTeachers.map((t) => (
                    <tr key={t.id} className="hover:bg-[rgba(20,32,46,0.01)]">
                      <td className="py-[var(--space-3)] px-[var(--space-2)]">
                        <div className="font-semibold text-[var(--text-on-dark)]">
                          {t.full_name}
                        </div>
                        {t.is_demo && (
                          <span className="inline-block text-[0.7rem] px-1.5 py-0.5 rounded bg-[var(--black-3)] text-[var(--text-muted-on-dark)] font-bold mt-0.5">
                            Fiche de démo
                          </span>
                        )}
                      </td>
                      <td className="py-[var(--space-3)] px-[var(--space-2)]">
                        {t.status === "verified" && <Badge type="verified_teacher" />}
                        {t.status === "unclaimed" && <Badge type="unverified" label="Non revendiquée" />}
                        {t.status === "pending" && (
                          <span className="inline-flex items-center gap-1 text-[0.75rem] font-bold px-2 py-0.5 rounded bg-[var(--black-3)] text-[var(--white)] border border-[var(--white)]">
                            <Clock className="h-3 w-3" />
                            Revendication en cours
                          </span>
                        )}
                      </td>
                      <td className="py-[var(--space-3)] px-[var(--space-2)] text-[var(--text-muted-on-dark)]">
                        {t.institutions[0]?.name || "Non spécifié"}
                      </td>
                      <td className="py-[var(--space-3)] px-[var(--space-2)] tabular-nums">
                        <span className="font-medium text-[var(--text-on-dark)]">
                          {t.courses.length} cours
                        </span>{" "}
                        ·{" "}
                        <span className="text-[var(--text-muted-on-dark)]">
                          {t.totalReviews} avis
                        </span>
                      </td>
                      <td className="py-[var(--space-3)] px-[var(--space-2)] text-right">
                        <Link
                          href={`/enseignants/${t.id}`}
                          className="inline-flex items-center gap-1 text-small font-semibold text-[var(--green)] hover:underline"
                        >
                          Consulter
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* CONTENU ONGLET 4 : ÉVÉNEMENTS & INTÉRÊTS */}
        {activeTab === "analytics" && (() => {
          const funnel = getReviewFunnelMetrics(events, 7);
          return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-6)]">
            <Card className="md:col-span-2 flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold font-display">
                    Parcours « premier avis » (7 derniers jours)
                  </h2>
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Taux de publication et abandons par étape selon les événements mesurés.
                  </p>
                </div>
                <span className="text-sm font-bold text-[var(--green)] tabular-nums">
                  Taux de publication : {funnel.publishRate}% ({funnel.published}/{funnel.clicks})
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-small border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-xs text-[var(--text-muted-on-dark)]">
                      <th className="py-2 pr-4 font-semibold">Indicateur</th>
                      <th className="py-2 px-4 font-semibold text-right">Nombre (7 j)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    <tr>
                      <td className="py-2 pr-4">Clics sur « Donne ton avis »</td>
                      <td className="py-2 px-4 text-right tabular-nums">{funnel.clicks}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Avis publiés</td>
                      <td className="py-2 px-4 text-right tabular-nums text-[var(--green)] font-semibold">{funnel.published}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Abandons à l’étape 1 (Note)</td>
                      <td className="py-2 px-4 text-right tabular-nums">{funnel.abandonsByStep.note}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Abandons à l’étape 2 (Cours)</td>
                      <td className="py-2 px-4 text-right tabular-nums">{funnel.abandonsByStep.cours}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Abandons à l’étape 3 (Commentaire)</td>
                      <td className="py-2 px-4 text-right tabular-nums">{funnel.abandonsByStep.commentaire}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Abandons à l’étape Compte</td>
                      <td className="py-2 px-4 text-right tabular-nums">{funnel.abandonsByStep.compte}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
            <Card className="flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
              <div>
                <h2 className="text-lg font-semibold font-display">
                  Liste d’attente « Bientôt disponible »
                </h2>
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  E-mails collectés auprès des utilisateurs intéressés par les fonctions futures.
                </p>
              </div>

              {waitlist.length === 0 ? (
                <p className="text-small text-[var(--text-muted-on-dark)] py-[var(--space-4)] text-center">
                  Aucune adresse enregistrée pour le moment.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-[var(--line)]">
                  {waitlist.map((w) => (
                    <div key={w.id} className="py-[var(--space-2)] flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-small">{w.email}</div>
                        <div className="text-[0.75rem] text-[var(--text-muted-on-dark)]">
                          Fonctionnalité : {w.feature_name}
                        </div>
                      </div>
                      <div className="text-[0.75rem] text-[var(--text-muted-on-dark)] tabular-nums">
                        {new Date(w.created_at).toLocaleDateString("fr-FR")}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="flex flex-col gap-[var(--space-4)] p-[var(--space-6)]">
              <div>
                <h2 className="text-lg font-semibold font-display">
                  Journal des événements clés (MVP)
                </h2>
                <p className="text-small text-[var(--text-muted-on-dark)]">
                  Suivi des actions utilisateur (recherches, fiches créées, avis déposés).
                </p>
              </div>

              {events.length === 0 ? (
                <p className="text-small text-[var(--text-muted-on-dark)] py-[var(--space-4)] text-center">
                  Aucun événement consigné dans cette session.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-[var(--line)] max-h-80 overflow-y-auto">
                  {events.slice(0, 20).map((evt) => (
                    <div key={evt.id} className="py-[var(--space-2)] flex items-center justify-between text-small">
                      <div>
                        <span className="font-semibold text-[var(--green)]">
                          {evt.type}
                        </span>
                        {evt.details && (
                          <div className="text-[0.75rem] text-[var(--text-muted-on-dark)] font-mono truncate max-w-xs">
                            {JSON.stringify(evt.details)}
                          </div>
                        )}
                      </div>
                      <div className="text-[0.75rem] text-[var(--text-muted-on-dark)] tabular-nums shrink-0">
                        {new Date(evt.created_at).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
          );
        })()}

        {/* Encart S7 : Analyse automatique des documents : bientôt disponible */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-4)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black-2)] border border-[var(--line)] text-small shadow-1">
          <div className="flex items-center gap-[var(--space-3)]">
            <Sparkles className="h-5 w-5 text-[var(--green)] shrink-0" />
            <div>
              <span className="font-semibold text-[var(--text-on-dark)]">
                {fr.admin.automatedAnalysisNotice}
              </span>
              <p className="text-small text-[var(--text-muted-on-dark)]">
                L’extraction OCR automatique des diplômes et attestations sera intégrée prochainement.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsComingSoonOpen(true)}
            className="shrink-0"
          >
            Me prévenir
          </Button>
        </div>

        {/* MODAL D'EXAMEN D'UN DOSSIER DE VÉRIFICATION */}
        {selectedRequest && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exam-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-[var(--space-4)] bg-[rgba(20,32,46,0.6)] backdrop-blur-sm animate-fade-in"
          >
            <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto p-[var(--space-6)] flex flex-col gap-[var(--space-6)] shadow-2 bg-[var(--black-2)]">
              {/* En-tête modal */}
              <div className="flex items-start justify-between border-b border-[var(--line)] pb-[var(--space-4)]">
                <div>
                  <div className="inline-flex items-center gap-[var(--space-2)] mb-[var(--space-1)]">
                    <span className="text-[0.75rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--green)] text-[var(--on-green)]">
                      {selectedRequest.type === "teacher_identity"
                        ? "Dossier Enseignant"
                        : "Dossier Inscription Étudiante"}
                    </span>
                    <span className="text-small text-[var(--text-muted-on-dark)] tabular-nums">
                      {new Date(selectedRequest.created_at).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <h3 id="exam-modal-title" className="text-xl font-bold font-display">
                    Examen du dossier : {selectedRequest.user_name}
                  </h3>
                  <p className="text-small text-[var(--text-muted-on-dark)]">
                    Adresse e-mail : <span className="font-semibold">{selectedRequest.user_email}</span>
                  </p>
                </div>

                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] p-1 rounded"
                >
                  ✕
                </button>
              </div>

              {/* Alerte si revendication multiple */}
              {selectedRequest.has_duplicate_claim && (
                <WarningBanner
                  title="Attention : Revendication multiple détectée"
                  message="Cette fiche a fait l’objet de plusieurs demandes simultanées. Vérifiez attentivement la conformité du justificatif officiel avant toute validation."
                />
              )}

              {/* Détails déclarés */}
              <div className="flex flex-col gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] bg-[var(--black)] border border-[var(--line)] text-small">
                <h4 className="font-semibold text-[var(--text-on-dark)]">
                  Informations déclarées par le demandeur
                </h4>
                {selectedRequest.type === "teacher_identity" ? (
                  <div className="flex flex-col gap-[var(--space-2)]">
                    <div>
                      <span className="font-semibold">Fiche ciblée : </span>
                      <span>{selectedRequest.teacher_name}</span>
                    </div>
                    {selectedRequest.declared_affiliations &&
                      selectedRequest.declared_affiliations.length > 0 && (
                        <div>
                          <span className="font-semibold">Établissements déclarés : </span>
                          <ul className="list-disc list-inside mt-1 space-y-1">
                            {selectedRequest.declared_affiliations.map((aff, i) => (
                              <li key={i}>
                                {aff.institution_name} ({aff.start_year || "?"} -{" "}
                                {aff.end_year || "actuel"})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    {selectedRequest.declared_courses &&
                      selectedRequest.declared_courses.length > 0 && (
                        <div>
                          <span className="font-semibold">Cours déclarés à certifier : </span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {selectedRequest.declared_courses.map((c, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded text-[0.75rem] bg-[var(--black-2)] border border-[var(--line)] font-medium"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div>
                    <span className="font-semibold">Établissement d’inscription : </span>
                    <span>{selectedRequest.institution_name}</span>
                  </div>
                )}
              </div>

              {/* Prévisualisation de la pièce justificative */}
              <div className="flex flex-col gap-[var(--space-2)]">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-small">
                    Pièce justificative déposée ({selectedRequest.file_name})
                  </h4>
                  {selectedRequest.file_data_url && (
                    <a
                      href={selectedRequest.file_data_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[0.75rem] font-semibold text-[var(--green)] hover:underline inline-flex items-center gap-1"
                    >
                      Ouvrir dans un nouvel onglet
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="border border-[var(--line)] rounded-[var(--radius-md)] bg-[var(--black)] p-[var(--space-2)] flex flex-col items-center justify-center min-h-[220px] max-h-[360px] overflow-auto">
                  {selectedRequest.file_data_url ? (
                    selectedRequest.file_data_url.startsWith("data:image") ||
                    selectedRequest.file_name.endsWith(".jpg") ||
                    selectedRequest.file_name.endsWith(".png") ? (
                      <img
                        src={selectedRequest.file_data_url}
                        alt="Pièce justificative"
                        className="max-h-[340px] w-auto object-contain rounded shadow-1 bg-[var(--black-2)]"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 p-6 text-center">
                        <FileText className="h-12 w-12 text-[var(--green)]" />
                        <span className="font-semibold text-small">
                          Document PDF : {selectedRequest.file_name}
                        </span>
                        <a
                          href={selectedRequest.file_data_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2"
                        >
                          <Button variant="secondary" size="sm">
                            Visualiser le PDF complet
                          </Button>
                        </a>
                      </div>
                    )
                  ) : (
                    <div className="text-[var(--text-muted-on-dark)] text-small text-center py-8">
                      Document non accessible en aperçu direct.
                    </div>
                  )}
                </div>
              </div>

              {/* Note d'administration */}
              <div className="flex flex-col gap-[var(--space-2)]">
                <label className="text-small font-semibold">
                  Note d’administration{" "}
                  <span className="text-[var(--text-muted-on-dark)] font-normal">
                    (obligatoire en cas de refus pour motiver la décision)
                  </span>
                </label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Ex : Inscription vérifiée conforme pour l’année en cours. / Document flou ou illisible, merci de transmettre une attestation officielle."
                  rows={3}
                  className="w-full p-[var(--space-3)] text-small border border-[var(--line)] rounded-[var(--radius-md)] bg-[var(--black-2)] focus:outline-none focus:ring-2 focus:ring-[var(--green)]"
                />
              </div>

              {examError && (
                <div className="p-[var(--space-3)] rounded-[var(--radius-md)] bg-[var(--error-bg)] text-[var(--error)] text-small flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{examError}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-[var(--space-3)] pt-[var(--space-2)] border-t border-[var(--line)]">
                <Button
                  variant="secondary"
                  onClick={() => setSelectedRequest(null)}
                  disabled={isProcessing}
                  className="w-full sm:w-auto"
                >
                  Fermer sans statuer
                </Button>

                <div className="flex items-center gap-[var(--space-2)] w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    onClick={handleReject}
                    isLoading={isProcessing}
                    className="w-full sm:w-auto border-[var(--error)] text-[var(--error)] hover:bg-[var(--error-bg)]"
                  >
                    Refuser
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleApprove}
                    isLoading={isProcessing}
                    className="w-full sm:w-auto bg-[var(--green)] hover:bg-[var(--green-hover)] border-none text-[var(--on-green)]"
                  >
                    Approuver la vérification
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Modale Bientôt disponible pour l'encart S7 */}
        <ComingSoonModal
          isOpen={isComingSoonOpen}
          onClose={() => setIsComingSoonOpen(false)}
          featureName="Analyse automatique des documents (OCR)"
          featureTitle="Analyse automatique des documents"
          featureDescription="Notre module de reconnaissance automatique des attestations universitaires par IA permettra la validation instantanée des pièces justificatives."
        />
      </Container>
    </div>
  );
}
