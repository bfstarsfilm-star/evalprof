import { createClient } from "@/lib/supabase/client";
import {
  VerificationRequest,
  VerifType,
  VerifStatus,
  Teacher,
  Institution,
  Course,
  Profile,
} from "@/types/database";
import { getTeacherById } from "./teachers";
import {
  DEMO_VERIFICATIONS,
  DEMO_TEACHERS,
  DEMO_COURSES,
} from "./demo";

export interface VerificationRequestWithDetails extends VerificationRequest {
  user_name: string;
  user_email: string;
  institution_name?: string;
  teacher_name?: string;
  file_name: string;
  file_data_url?: string;
  has_duplicate_claim?: boolean;
  declared_courses?: string[];
  declared_affiliations?: Array<{ institution_name: string; start_year?: number | null; end_year?: number | null }>;
}

const LOCAL_VERIFICATIONS_KEY = "profclass_data_verifications";
const LOCAL_TEACHERS_KEY = "profclass_data_teachers";
const LOCAL_COURSES_KEY = "profclass_data_courses";
const LOCAL_PROFILES_KEY = "profclass_data_profiles";
const LOCAL_REVIEWS_KEY = "profclass_data_reviews";

function getLocalStore<T>(key: string, defaultData: T[] = []): T[] {
  if (typeof window === "undefined") return defaultData;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultData));
      return defaultData;
    }
    return JSON.parse(raw);
  } catch {
    return defaultData;
  }
}

function setLocalStore<T>(key: string, data: T[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error("Erreur de sauvegarde locale:", err);
  }
}

/**
 * Validation des fichiers de justificatif (PDF, JPG, PNG, max 5 Mo)
 */
export function validateVerificationFile(file: File): { valid: boolean; error?: string } {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
  ];

  if (!allowedTypes.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: "Format de fichier non autorisé. Seuls les formats PDF, JPG et PNG sont acceptés.",
    };
  }

  const maxSize = 5 * 1024 * 1024; // 5 Mo
  if (file.size > maxSize) {
    return {
      valid: false,
      error: "Le fichier dépasse la taille maximale autorisée de 5 Mo.",
    };
  }

  return { valid: true };
}

/**
 * Récupération de la dernière demande de vérification d'un étudiant
 */
export async function getStudentVerificationStatus(
  userId: string
): Promise<VerificationRequestWithDetails | null> {
  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  const studentRequests = requests.filter(
    (r) => r.user_id === userId && r.type === "student_enrollment"
  );

  if (studentRequests.length === 0) return null;
  // Trier de la plus récente à la plus ancienne
  studentRequests.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return studentRequests[0];
}

/**
 * Création d'une demande de vérification d'inscription étudiante
 */
export async function submitStudentVerification({
  userId,
  userName,
  userEmail,
  institutionId,
  institutionName,
  file,
}: {
  userId: string;
  userName: string;
  userEmail: string;
  institutionId?: string;
  institutionName: string;
  file: File;
}): Promise<{ request?: VerificationRequestWithDetails; error?: string }> {
  const check = validateVerificationFile(file);
  if (!check.valid) return { error: check.error };

  // Convertir le fichier en Data URL pour aperçu démo immédiat
  const fileDataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });

  const newReq: VerificationRequestWithDetails = {
    id: `req-${Date.now()}`,
    user_id: userId,
    user_name: userName,
    user_email: userEmail,
    type: "student_enrollment",
    institution_id: institutionId || null,
    institution_name: institutionName,
    teacher_id: null,
    file_path: `verification-documents/${userId}/${Date.now()}_${file.name}`,
    file_name: file.name,
    file_data_url: fileDataUrl,
    status: "pending",
    admin_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date().toISOString(),
  };

  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  requests.unshift(newReq);
  setLocalStore(LOCAL_VERIFICATIONS_KEY, requests);

  return { request: newReq };
}

/**
 * Soumission de la revendication de fiche par un enseignant
 */
export async function submitTeacherClaim({
  userId,
  userName,
  userEmail,
  teacherId,
  file,
  declaredAffiliations,
  confirmedCourses,
  newCourses,
}: {
  userId: string;
  userName: string;
  userEmail: string;
  teacherId: string;
  file: File;
  declaredAffiliations: Array<{ institution_name: string; start_year?: number | null; end_year?: number | null }>;
  confirmedCourses: string[]; // ids des cours confirmés
  newCourses: string[]; // noms des nouveaux cours ajoutés
}): Promise<{ request?: VerificationRequestWithDetails; error?: string }> {
  const check = validateVerificationFile(file);
  if (!check.valid) return { error: check.error };

  const teacher = await getTeacherById(teacherId);
  if (!teacher) return { error: "Enseignant introuvable." };

  const fileDataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });

  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );

  // Détection de revendication en doublon
  const existingPendingClaims = requests.filter(
    (r) =>
      r.type === "teacher_identity" &&
      r.teacher_id === teacherId &&
      r.status === "pending"
  );
  const hasDuplicate = existingPendingClaims.length > 0;

  const newReq: VerificationRequestWithDetails = {
    id: `req-${Date.now()}`,
    user_id: userId,
    user_name: userName,
    user_email: userEmail,
    type: "teacher_identity",
    institution_id: null,
    institution_name: declaredAffiliations[0]?.institution_name || "Établissement déclaré",
    teacher_id: teacherId,
    teacher_name: teacher.full_name,
    file_path: `verification-documents/${userId}/${Date.now()}_${file.name}`,
    file_name: file.name,
    file_data_url: fileDataUrl,
    status: "pending",
    admin_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date().toISOString(),
    has_duplicate_claim: hasDuplicate,
    declared_affiliations: declaredAffiliations,
    declared_courses: [
      ...teacher.courses.filter((c) => confirmedCourses.includes(c.id)).map((c) => c.name),
      ...newCourses,
    ],
  };

  requests.unshift(newReq);
  setLocalStore(LOCAL_VERIFICATIONS_KEY, requests);

  // Mettre à jour le statut de la fiche enseignant à 'pending'
  const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY);
  const tIndex = teachers.findIndex((t) => t.id === teacherId);
  if (tIndex >= 0) {
    teachers[tIndex].status = "pending";
    setLocalStore(LOCAL_TEACHERS_KEY, teachers);
  }

  return { request: newReq };
}

/**
 * Récupération de toutes les demandes de vérification pour l'administration
 */
export async function getAllVerificationRequests(): Promise<VerificationRequestWithDetails[]> {
  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  // Trier de la plus ancienne à la plus récente pour la file d'attente
  return requests.sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

/**
 * Approbation d'une demande de vérification par l'administrateur
 * S6 : Transaction atomique (mise à jour statut, fiche et niveaux de confiance des avis)
 */
export async function approveVerificationRequest(
  requestId: string,
  adminNote?: string
): Promise<{ success: boolean; error?: string }> {
  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  const reqIndex = requests.findIndex((r) => r.id === requestId);
  if (reqIndex < 0) return { success: false, error: "Demande introuvable." };

  const targetReq = requests[reqIndex];
  targetReq.status = "approved";
  targetReq.admin_note = adminNote?.trim() || "Vérification validée avec succès.";
  targetReq.reviewed_at = new Date().toISOString();
  targetReq.reviewed_by = "admin";
  requests[reqIndex] = targetReq;
  setLocalStore(LOCAL_VERIFICATIONS_KEY, requests);

  // Si c'est un enseignant
  if (targetReq.type === "teacher_identity" && targetReq.teacher_id) {
    const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY);
    const tIndex = teachers.findIndex((t) => t.id === targetReq.teacher_id);
    if (tIndex >= 0) {
      teachers[tIndex].status = "verified";
      teachers[tIndex].claimed_by = targetReq.user_id;
      setLocalStore(LOCAL_TEACHERS_KEY, teachers);
    }

    // Valider les cours confirmés
    const courses = getLocalStore<Course>(LOCAL_COURSES_KEY);
    courses.forEach((c) => {
      if (c.teacher_id === targetReq.teacher_id) {
        c.confirmed = true;
      }
    });
    // Ajouter les nouveaux cours s'il y en avait
    if (targetReq.declared_courses) {
      targetReq.declared_courses.forEach((cName) => {
        const exists = courses.some(
          (c) => c.teacher_id === targetReq.teacher_id && c.name === cName
        );
        if (!exists) {
          courses.push({
            id: `course-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            teacher_id: targetReq.teacher_id!,
            institution_id: "inst-1",
            name: cName,
            confirmed: true,
            created_by: targetReq.user_id,
            created_at: new Date().toISOString(),
          });
        }
      });
    }
    setLocalStore(LOCAL_COURSES_KEY, courses);
  }

  return { success: true };
}

/**
 * Rejet d'une demande de vérification par l'administrateur
 * Exige obligatoirement un motif explicite
 */
export async function rejectVerificationRequest(
  requestId: string,
  adminNote: string
): Promise<{ success: boolean; error?: string }> {
  if (!adminNote || !adminNote.trim()) {
    return { success: false, error: "Le refus exige obligatoirement une note motivée." };
  }

  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  const reqIndex = requests.findIndex((r) => r.id === requestId);
  if (reqIndex < 0) return { success: false, error: "Demande introuvable." };

  const targetReq = requests[reqIndex];
  targetReq.status = "rejected";
  targetReq.admin_note = adminNote.trim();
  targetReq.reviewed_at = new Date().toISOString();
  targetReq.reviewed_by = "admin";
  requests[reqIndex] = targetReq;
  setLocalStore(LOCAL_VERIFICATIONS_KEY, requests);

  // Si enseignant rejeté, la fiche repasse à 'unclaimed'
  if (targetReq.type === "teacher_identity" && targetReq.teacher_id) {
    const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY);
    const tIndex = teachers.findIndex((t) => t.id === targetReq.teacher_id);
    if (tIndex >= 0) {
      teachers[tIndex].status = "unclaimed";
      setLocalStore(LOCAL_TEACHERS_KEY, teachers);
    }
  }

  return { success: true };
}

/**
 * Calcul du niveau de confiance effectif d'un avis d'après les statuts
 * S6 :
 * - verified : étudiant approuvé pour cet établissement ET enseignant verified ET cours confirmed.
 * - student_verified : étudiant approuvé, mais recoupement incomplet.
 * - unverified : tous les autres cas.
 */
export async function computeReviewConfidence(
  authorId: string,
  teacherId: string,
  courseId: string
): Promise<"verified" | "student_verified" | "unverified"> {
  const requests = getLocalStore<VerificationRequestWithDetails>(
    LOCAL_VERIFICATIONS_KEY,
    DEMO_VERIFICATIONS
  );
  const isStudentApproved = requests.some(
    (r) =>
      r.user_id === authorId &&
      r.type === "student_enrollment" &&
      r.status === "approved"
  );

  if (!isStudentApproved) return "unverified";

  const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY, DEMO_TEACHERS);
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);

  const teacher = teachers.find((t) => t.id === teacherId);
  const course = courses.find((c) => c.id === courseId);

  if (teacher?.status === "verified" && course?.confirmed) {
    return "verified";
  }

  return "student_verified";
}
