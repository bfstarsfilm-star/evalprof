import { createClient } from "@/lib/supabase/client";
import {
  Teacher,
  Institution,
  Course,
  TeacherAffiliation,
  Review,
  UserRole,
} from "@/types/database";

export interface TeacherWithDetails extends Teacher {
  institutions: Array<Institution & { start_year?: number | null; end_year?: number | null }>;
  courses: Course[];
  averageRating: number;
  totalReviews: number;
}

export interface PublicReviewItem {
  id: string;
  teacher_id: string;
  course_id: string;
  course_name: string;
  institution_name: string;
  author_id: string; // Utilisé uniquement pour permettre la détection de son propre avis côté client connecté
  display_author: string; // "Étudiant(e) · [nom de l'établissement]"
  rating: number;
  comment: string;
  confidence_level: "verified" | "student_verified" | "unverified";
  created_at: string;
  updated_at: string | null;
}

// Fonction utilitaire de normalisation tolérante aux accents et à la casse
export function normalizeSearchString(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Clé de stockage local pour le mode démo/local
const LOCAL_TEACHERS_KEY = "profclass_data_teachers";
const LOCAL_INSTITUTIONS_KEY = "profclass_data_institutions";
const LOCAL_COURSES_KEY = "profclass_data_courses";
const LOCAL_AFFILIATIONS_KEY = "profclass_data_affiliations";
const LOCAL_REVIEWS_KEY = "profclass_data_reviews";

import {
  DEMO_INSTITUTIONS,
  DEMO_TEACHERS,
  DEMO_AFFILIATIONS,
  DEMO_COURSES,
  DEMO_REVIEWS,
  resetDemoData,
  IPERMIC_INSTITUTION,
  IPERMIC_SEEDED_TEACHERS,
  IPERMIC_SEEDED_AFFILIATIONS,
  IPERMIC_SEEDED_COURSES,
} from "./demo";

// Initialisation de quelques données de base si le stockage local est vide
function getLocalStore<T>(key: string, defaultData: T[] = []): T[] {
  if (typeof window === "undefined") return defaultData;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultData));
      return defaultData;
    }
    const parsed = JSON.parse(raw) as any[];

    // Synchronisation idempotente des enseignants réels de l'IPERMIC
    if (key === LOCAL_TEACHERS_KEY) {
      const existingIds = new Set(parsed.map((p) => p.id));
      const missing = IPERMIC_SEEDED_TEACHERS.filter((t) => !existingIds.has(t.id));
      if (missing.length > 0) {
        parsed.unshift(...missing);
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    } else if (key === LOCAL_INSTITUTIONS_KEY) {
      const hasIpermic = parsed.some((i) => i.id === IPERMIC_INSTITUTION.id);
      if (!hasIpermic) {
        parsed.unshift(IPERMIC_INSTITUTION);
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    } else if (key === LOCAL_COURSES_KEY) {
      const existingIds = new Set(parsed.map((c) => c.id));
      const missing = IPERMIC_SEEDED_COURSES.filter((c) => !existingIds.has(c.id));
      if (missing.length > 0) {
        parsed.push(...missing);
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    } else if (key === LOCAL_AFFILIATIONS_KEY) {
      const existingIds = new Set(parsed.map((a) => a.id));
      const missing = IPERMIC_SEEDED_AFFILIATIONS.filter((a) => !existingIds.has(a.id));
      if (missing.length > 0) {
        parsed.push(...missing);
        localStorage.setItem(key, JSON.stringify(parsed));
      }
    }

    return parsed as T[];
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

export { resetDemoData };

/**
 * Recherche des enseignants tolérante aux accents et à la casse
 */
export async function searchTeachers(query: string): Promise<TeacherWithDetails[]> {
  const normalizedQuery = normalizeSearchString(query);

  const supabase = createClient();
  if (supabase) {
    try {
      const { data: teachersData } = await supabase
        .from("teachers")
        .select(`
          *,
          teacher_affiliations (
            start_year,
            end_year,
            institutions (*)
          ),
          courses (*),
          reviews (rating)
        `);

      if (teachersData && teachersData.length > 0) {
        return teachersData
          .map((t: any) => {
            const institutions = (t.teacher_affiliations || [])
              .map((aff: any) => ({
                ...aff.institutions,
                start_year: aff.start_year,
                end_year: aff.end_year,
              }))
              .filter(Boolean);

            const reviewsList = t.reviews || [];
            const total = reviewsList.length;
            const sum = reviewsList.reduce((acc: number, r: any) => acc + r.rating, 0);
            const average = total > 0 ? Number((sum / total).toFixed(1)) : 0;

            return {
              id: t.id,
              full_name: t.full_name,
              created_by: t.created_by,
              claimed_by: t.claimed_by,
              status: t.status,
              is_demo: t.is_demo,
              created_at: t.created_at,
              institutions,
              courses: t.courses || [],
              averageRating: average,
              totalReviews: total,
            };
          })
          .filter((t) => {
            if (!normalizedQuery) return true;
            const matchName = normalizeSearchString(t.full_name).includes(normalizedQuery);
            const matchInst = t.institutions.some((inst: Institution) =>
              normalizeSearchString(inst.name).includes(normalizedQuery)
            );
            const matchCourse = t.courses.some((c: Course) =>
              normalizeSearchString(c.name).includes(normalizedQuery) ||
              (c.code && normalizeSearchString(c.code).includes(normalizedQuery)) ||
              (c.filiere_code && normalizeSearchString(c.filiere_code).includes(normalizedQuery))
            );
            return matchName || matchInst || matchCourse;
          })
          .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));
      }
    } catch (err) {
      console.warn("Erreur requête Supabase searchTeachers, passage au mode local:", err);
    }
  }

  // Fallback local
  const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY, DEMO_TEACHERS);
  const affiliations = getLocalStore<TeacherAffiliation>(LOCAL_AFFILIATIONS_KEY, DEMO_AFFILIATIONS);
  const institutions = getLocalStore<Institution>(LOCAL_INSTITUTIONS_KEY, DEMO_INSTITUTIONS);
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);
  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);

  return teachers
    .map((t) => {
      const teacherAffs = affiliations.filter((a) => a.teacher_id === t.id);
      const teacherInsts = teacherAffs
        .map((a) => {
          const inst = institutions.find((i) => i.id === a.institution_id);
          if (!inst) return null;
          return {
            ...inst,
            start_year: a.start_year,
            end_year: a.end_year,
          };
        })
        .filter(Boolean) as (Institution & { start_year?: number | null; end_year?: number | null })[];

      const teacherCourses = courses.filter((c) => c.teacher_id === t.id);
      const teacherReviews = reviews.filter((r) => r.teacher_id === t.id);
      const total = teacherReviews.length;
      const sum = teacherReviews.reduce((acc, r) => acc + r.rating, 0);
      const average = total > 0 ? Number((sum / total).toFixed(1)) : 0;

      return {
        ...t,
        institutions: teacherInsts,
        courses: teacherCourses,
        averageRating: average,
        totalReviews: total,
      };
    })
    .filter((t) => {
      if (!normalizedQuery) return true;
      const matchName = normalizeSearchString(t.full_name).includes(normalizedQuery);
      const matchInst = t.institutions.some((inst) =>
        normalizeSearchString(inst.name).includes(normalizedQuery)
      );
      const matchCourse = t.courses.some((c) =>
        normalizeSearchString(c.name).includes(normalizedQuery) ||
        (c.code && normalizeSearchString(c.code).includes(normalizedQuery)) ||
        (c.filiere_code && normalizeSearchString(c.filiere_code).includes(normalizedQuery))
      );
      return matchName || matchInst || matchCourse;
    })
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));
}

/**
 * Contrôle anti-doublon avant création d'une fiche
 */
export async function findSimilarTeachers(name: string): Promise<TeacherWithDetails[]> {
  const trimmed = name.trim();
  if (trimmed.length < 2) return [];

  const all = await searchTeachers("");
  const normalizedInput = normalizeSearchString(trimmed);
  const inputWords = normalizedInput.split(/\s+/).filter((w) => w.length > 1);

  return all.filter((t) => {
    const normalizedName = normalizeSearchString(t.full_name);
    // Exact match ou inclusion
    if (normalizedName === normalizedInput) return true;
    if (normalizedName.includes(normalizedInput) || normalizedInput.includes(normalizedName)) return true;

    // Détection par correspondance des mots (nom, prénom)
    const nameWords = normalizedName.split(/\s+/).filter((w) => w.length > 1);
    const commonWords = inputWords.filter((w) => nameWords.includes(w));
    return commonWords.length > 0;
  });
}

/**
 * Récupère un enseignant par son identifiant avec ses détails complets
 */
export async function getTeacherById(id: string): Promise<TeacherWithDetails | null> {
  const all = await searchTeachers("");
  return all.find((t) => t.id === id) || null;
}

/**
 * Liste de toutes les institutions enregistrées
 */
export async function getInstitutions(): Promise<Institution[]> {
  const supabase = createClient();
  if (supabase) {
    try {
      const { data } = await supabase.from("institutions").select("*").order("name");
      if (data && data.length > 0) return data;
    } catch (e) {
      console.warn("Supabase getInstitutions error:", e);
    }
  }
  return getLocalStore<Institution>(LOCAL_INSTITUTIONS_KEY, DEMO_INSTITUTIONS);
}

/**
 * Création d'une nouvelle fiche enseignant
 */
export async function createTeacher({
  fullName,
  institutionName,
  institutionCountry,
  institutionCity,
  firstCourseName,
  creatorId,
  creatorRole,
}: {
  fullName: string;
  institutionName: string;
  institutionCountry?: string;
  institutionCity?: string;
  firstCourseName: string;
  creatorId: string;
  creatorRole: UserRole;
}): Promise<{ teacher: TeacherWithDetails; error?: string }> {
  const isTeacherCreator = creatorRole === "teacher";
  const teacherStatus = isTeacherCreator ? "pending" : "unclaimed";
  const claimedBy = isTeacherCreator ? creatorId : null;

  const supabase = createClient();

  if (supabase) {
    try {
      // 1. Chercher ou créer l'institution
      let institutionId: string | null = null;
      const { data: existingInst } = await supabase
        .from("institutions")
        .select("id")
        .ilike("name", institutionName.trim())
        .maybeSingle();

      if (existingInst) {
        institutionId = existingInst.id;
      } else {
        const { data: newInst, error: instErr } = await supabase
          .from("institutions")
          .insert({
            name: institutionName.trim(),
            country: institutionCountry?.trim() || null,
            city: institutionCity?.trim() || null,
            created_by: creatorId,
          })
          .select("id")
          .single();

        if (instErr) throw instErr;
        institutionId = newInst.id;
      }

      // 2. Créer l'enseignant
      const { data: newTeacher, error: teachErr } = await supabase
        .from("teachers")
        .insert({
          full_name: fullName.trim(),
          created_by: creatorId,
          claimed_by: claimedBy,
          status: teacherStatus,
        })
        .select("*")
        .single();

      if (teachErr) throw teachErr;

      // 3. Créer l'affiliation
      if (institutionId) {
        await supabase.from("teacher_affiliations").insert({
          teacher_id: newTeacher.id,
          institution_id: institutionId,
          start_year: new Date().getFullYear(),
        });
      }

      // 4. Créer le premier cours
      if (institutionId && firstCourseName.trim()) {
        await supabase.from("courses").insert({
          teacher_id: newTeacher.id,
          institution_id: institutionId,
          name: firstCourseName.trim(),
          confirmed: false,
          created_by: creatorId,
        });
      }

      const created = await getTeacherById(newTeacher.id);
      if (created) return { teacher: created };
    } catch (err: any) {
      console.warn("Erreur Supabase createTeacher, passage au mode local:", err);
    }
  }

  // Fallback local
  const institutions = getLocalStore<Institution>(LOCAL_INSTITUTIONS_KEY, DEMO_INSTITUTIONS);
  let institution = institutions.find(
    (i) => normalizeSearchString(i.name) === normalizeSearchString(institutionName)
  );

  if (!institution) {
    institution = {
      id: `inst-${Date.now()}`,
      name: institutionName.trim(),
      country: institutionCountry?.trim() || null,
      city: institutionCity?.trim() || null,
      created_by: creatorId,
    };
    institutions.push(institution);
    setLocalStore(LOCAL_INSTITUTIONS_KEY, institutions);
  }

  const teacherId = `teach-${Date.now()}`;
  const newTeacher: Teacher = {
    id: teacherId,
    full_name: fullName.trim(),
    created_by: creatorId,
    claimed_by: claimedBy,
    status: teacherStatus,
    is_demo: false,
    created_at: new Date().toISOString(),
  };

  const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY, DEMO_TEACHERS);
  teachers.unshift(newTeacher);
  setLocalStore(LOCAL_TEACHERS_KEY, teachers);

  // Affiliation
  const affiliations = getLocalStore<TeacherAffiliation>(LOCAL_AFFILIATIONS_KEY, DEMO_AFFILIATIONS);
  affiliations.push({
    id: `aff-${Date.now()}`,
    teacher_id: teacherId,
    institution_id: institution.id,
    start_year: new Date().getFullYear(),
    end_year: null,
    created_at: new Date().toISOString(),
  });
  setLocalStore(LOCAL_AFFILIATIONS_KEY, affiliations);

  // Cours
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);
  const newCourse: Course = {
    id: `course-${Date.now()}`,
    teacher_id: teacherId,
    institution_id: institution.id,
    name: firstCourseName.trim(),
    confirmed: false,
    created_by: creatorId,
    created_at: new Date().toISOString(),
  };
  courses.push(newCourse);
  setLocalStore(LOCAL_COURSES_KEY, courses);

  const createdDetails: TeacherWithDetails = {
    ...newTeacher,
    institutions: [{ ...institution, start_year: new Date().getFullYear(), end_year: null }],
    courses: [newCourse],
    averageRating: 0,
    totalReviews: 0,
  };

  return { teacher: createdDetails };
}

/**
 * Récupération des avis d'un enseignant avec anonymisation stricte
 */
export async function getTeacherReviews(
  teacherId: string,
  courseIdFilter?: string
): Promise<{
  reviews: PublicReviewItem[];
  averageRating: number;
  totalReviews: number;
  distribution: { [star: number]: number };
}> {
  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);
  const institutions = getLocalStore<Institution>(LOCAL_INSTITUTIONS_KEY, DEMO_INSTITUTIONS);
  const teachers = getLocalStore<Teacher>(LOCAL_TEACHERS_KEY, DEMO_TEACHERS);

  const teacher = teachers.find((t) => t.id === teacherId);
  const teacherReviews = reviews.filter((r) => r.teacher_id === teacherId);

  // Calcul des statistiques globales pour cet enseignant
  const totalReviews = teacherReviews.length;
  const sumRatings = teacherReviews.reduce((sum, r) => sum + r.rating, 0);
  const averageRating = totalReviews > 0 ? Number((sumRatings / totalReviews).toFixed(1)) : 0;

  const distribution: { [star: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  teacherReviews.forEach((r) => {
    if (r.rating >= 1 && r.rating <= 5) {
      distribution[r.rating] = (distribution[r.rating] || 0) + 1;
    }
  });

  // Filtre éventuel par cours
  let filtered = teacherReviews;
  if (courseIdFilter && courseIdFilter !== "all") {
    filtered = filtered.filter((r) => r.course_id === courseIdFilter);
  }

  // Tri du plus récent au plus ancien
  filtered.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Anonymisation conforme à S6 : "Étudiant(e) · [établissement du cours]"
  const publicReviews: PublicReviewItem[] = filtered.map((r) => {
    const course = courses.find((c) => c.id === r.course_id);
    const inst = course
      ? institutions.find((i) => i.id === course.institution_id)
      : null;
    const institutionName = inst ? inst.name : "Établissement non précisé";
    const courseName = course ? course.name : "Cours général";

    // Calcul du niveau de confiance conforme à S6
    let confidenceLevel: "verified" | "student_verified" | "unverified" = "unverified";
    const verifs = getLocalStore<any>("profclass_data_verifications", []);
    const isStudentApproved = verifs.some(
      (v: any) =>
        v.user_id === r.author_id &&
        v.type === "student_enrollment" &&
        v.status === "approved"
    );

    if (isStudentApproved) {
      if (teacher?.status === "verified" && course?.confirmed) {
        confidenceLevel = "verified";
      } else {
        confidenceLevel = "student_verified";
      }
    } else if (teacher?.status === "verified" && course?.confirmed) {
      confidenceLevel = "unverified";
    }

    return {
      id: r.id,
      teacher_id: r.teacher_id,
      course_id: r.course_id,
      course_name: courseName,
      institution_name: institutionName,
      author_id: r.author_id,
      display_author: `Étudiant(e) · ${institutionName}`,
      rating: r.rating,
      comment: r.comment,
      confidence_level: confidenceLevel,
      created_at: r.created_at,
      updated_at: r.updated_at,
    };
  });

  return {
    reviews: publicReviews,
    averageRating,
    totalReviews,
    distribution,
  };
}

/**
 * Récupère l'avis existant d'un étudiant pour un cours donné
 */
export async function getStudentReviewForCourse(
  authorId: string,
  courseId: string
): Promise<Review | null> {
  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);
  return (
    reviews.find((r) => r.author_id === authorId && r.course_id === courseId) || null
  );
}

/**
 * Enregistrement (création ou mise à jour) d'un avis d'étudiant
 */
export async function saveReview({
  teacherId,
  courseId,
  authorId,
  rating,
  comment,
  userRole,
}: {
  teacherId: string;
  courseId: string;
  authorId: string;
  rating: number;
  comment: string;
  userRole: UserRole;
}): Promise<{ review?: Review; error?: string }> {
  // RLS / Règle métier : Seuls les étudiants connectés peuvent déposer un avis
  if (userRole !== "student") {
    return { error: "Les avis sont réservés aux étudiants." };
  }
  if (rating < 1 || rating > 5) {
    return { error: "La note doit être comprise entre 1 et 5 étoiles." };
  }
  const trimmedComment = comment.trim();
  if (trimmedComment.length < 20 || trimmedComment.length > 1000) {
    return { error: "Le commentaire doit comporter entre 20 et 1000 caractères." };
  }

  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);
  const existingIndex = reviews.findIndex(
    (r) => r.author_id === authorId && r.course_id === courseId
  );

  let updatedReview: Review;

  if (existingIndex >= 0) {
    // Modification de l'avis existant
    updatedReview = {
      ...reviews[existingIndex],
      rating,
      comment: trimmedComment,
      updated_at: new Date().toISOString(),
    };
    reviews[existingIndex] = updatedReview;
  } else {
    // Création d'un nouvel avis
    updatedReview = {
      id: `rev-${Date.now()}`,
      teacher_id: teacherId,
      course_id: courseId,
      author_id: authorId,
      rating,
      comment: trimmedComment,
      created_at: new Date().toISOString(),
      updated_at: null,
    };
    reviews.unshift(updatedReview);
  }

  setLocalStore(LOCAL_REVIEWS_KEY, reviews);
  return { review: updatedReview };
}

/**
 * Suppression d'un avis par son auteur
 */
export async function deleteReview({
  reviewId,
  authorId,
}: {
  reviewId: string;
  authorId: string;
}): Promise<{ success: boolean; error?: string }> {
  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);
  const target = reviews.find((r) => r.id === reviewId);

  if (!target) {
    return { success: false, error: "Avis introuvable." };
  }
  if (target.author_id !== authorId) {
    return { success: false, error: "Vous n’êtes pas autorisé à supprimer cet avis." };
  }

  const remaining = reviews.filter((r) => r.id !== reviewId);
  setLocalStore(LOCAL_REVIEWS_KEY, remaining);
  return { success: true };
}

/**
 * Ajout d'un cours à un enseignant par un étudiant (lors du dépôt d'avis)
 */
export async function addCourseToTeacher({
  teacherId,
  institutionId,
  courseName,
  creatorId,
}: {
  teacherId: string;
  institutionId: string;
  courseName: string;
  creatorId: string;
}): Promise<Course> {
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);
  const newCourse: Course = {
    id: `course-${Date.now()}`,
    teacher_id: teacherId,
    institution_id: institutionId,
    name: courseName.trim(),
    confirmed: false,
    created_by: creatorId,
    created_at: new Date().toISOString(),
  };
  courses.push(newCourse);
  setLocalStore(LOCAL_COURSES_KEY, courses);
  return newCourse;
}

import { siteConfig } from "@/config/site";

export interface RankingFilters {
  country?: string;
  institutionId?: string;
  verifiedOnly?: boolean;
  query?: string;
}

export interface RankedTeacher extends TeacherWithDetails {
  rank: number;
  weightedScore: number;
}

export interface RankingResult {
  items: RankedTeacher[];
  unranked: TeacherWithDetails[];
  countries: string[];
  institutions: Institution[];
}

/**
 * Classement général pondéré (compatible Supabase & mode démo)
 * score = (v / (v + m)) * R + (m / (v + m)) * C
 */
export async function getRanking(filters: RankingFilters = {}): Promise<RankingResult> {
  const allTeachers = await searchTeachers("");

  // Calcul de C (moyenne globale de tous les avis de la plateforme)
  let totalRatingSum = 0;
  let totalReviewCount = 0;
  for (const t of allTeachers) {
    if (t.totalReviews > 0) {
      totalRatingSum += t.averageRating * t.totalReviews;
      totalReviewCount += t.totalReviews;
    }
  }
  const globalMean = totalReviewCount > 0 ? totalRatingSum / totalReviewCount : 0;
  const prior = siteConfig.RANKING_PRIOR;
  const minReviews = siteConfig.RANKING_MIN_REVIEWS;

  // Extraire les pays et établissements disponibles parmi les enseignants éligibles
  const eligibleBase = allTeachers.filter((t) => t.totalReviews >= minReviews);

  const countrySet = new Set<string>();
  const instMap = new Map<string, Institution>();

  for (const t of eligibleBase) {
    for (const inst of t.institutions) {
      if (inst.country) countrySet.add(inst.country);
      if (!filters.country || inst.country === filters.country) {
        instMap.set(inst.id, inst);
      }
    }
  }

  const countries = Array.from(countrySet).sort((a, b) => a.localeCompare(b, "fr"));
  const institutions = Array.from(instMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "fr")
  );

  // Filtrer
  const normalizedQuery = filters.query ? normalizeSearchString(filters.query) : "";
  const filtered = eligibleBase.filter((t) => {
    if (filters.verifiedOnly && t.status !== "verified") return false;
    if (filters.country && !t.institutions.some((i) => i.country === filters.country)) {
      return false;
    }
    if (
      filters.institutionId &&
      !t.institutions.some((i) => i.id === filters.institutionId)
    ) {
      return false;
    }
    if (normalizedQuery) {
      const matchName = normalizeSearchString(t.full_name).includes(normalizedQuery);
      const matchInst = t.institutions.some((i) =>
        normalizeSearchString(i.name).includes(normalizedQuery)
      );
      if (!matchName && !matchInst) return false;
    }
    return true;
  });

  // Calcul du score pondéré et tri
  const scored = filtered
    .map((t) => {
      const v = t.totalReviews;
      const R = t.averageRating;
      const weightedScore = (v / (v + prior)) * R + (prior / (v + prior)) * globalMean;
      return { ...t, weightedScore };
    })
    .sort((a, b) => {
      if (Math.abs(b.weightedScore - a.weightedScore) > 1e-9) {
        return b.weightedScore - a.weightedScore;
      }
      if (b.totalReviews !== a.totalReviews) {
        return b.totalReviews - a.totalReviews;
      }
      return a.full_name.localeCompare(b.full_name, "fr");
    })
    .map((t, index) => ({
      ...t,
      rank: index + 1,
    }));

  const unranked = allTeachers
    .filter((t) => t.totalReviews < minReviews)
    .filter((t) => {
      if (filters.country && !t.institutions.some((i) => i.country === filters.country)) {
        return false;
      }
      if (
        filters.institutionId &&
        !t.institutions.some((i) => i.id === filters.institutionId)
      ) {
        return false;
      }
      if (normalizedQuery) {
        const matchName = normalizeSearchString(t.full_name).includes(normalizedQuery);
        const matchInst = t.institutions.some((i) =>
          normalizeSearchString(i.name).includes(normalizedQuery)
        );
        if (!matchName && !matchInst) return false;
      }
      return true;
    })
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));

  return { items: scored, unranked, countries, institutions };
}

export interface LatestReviewCard {
  id: string;
  teacher_id: string;
  teacher_name: string;
  rating: number;
  comment: string;
  display_author: string;
  confidence_level: "verified" | "student_verified" | "unverified";
  created_at: string;
}

/**
 * Récupère les derniers avis publics (sans identité d'auteur)
 */
export async function getLatestPublicReviews(limit = 6): Promise<LatestReviewCard[]> {
  const teachers = await searchTeachers("");
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));

  const reviews = getLocalStore<Review>(LOCAL_REVIEWS_KEY, DEMO_REVIEWS);
  const courses = getLocalStore<Course>(LOCAL_COURSES_KEY, DEMO_COURSES);
  const institutions = getLocalStore<Institution>(LOCAL_INSTITUTIONS_KEY, DEMO_INSTITUTIONS);

  const sorted = [...reviews].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return sorted.slice(0, limit).map((r) => {
    const teacher = teacherMap.get(r.teacher_id);
    const course = courses.find((c) => c.id === r.course_id);
    const inst =
      institutions.find((i) => i.id === course?.institution_id) ||
      teacher?.institutions[0];
    const instName = inst?.name || "Établissement";
    const isTeacherVerified = teacher?.status === "verified";
    const isCourseConfirmed = course?.confirmed === true;

    const confidence_level: "verified" | "student_verified" | "unverified" =
      isTeacherVerified && isCourseConfirmed
        ? "verified"
        : r.author_id === "demo-student-id"
        ? "student_verified"
        : "unverified";

    return {
      id: r.id,
      teacher_id: r.teacher_id,
      teacher_name: teacher?.full_name || "Enseignant",
      rating: r.rating,
      comment: r.comment,
      display_author: `Étudiant(e) · ${instName}`,
      confidence_level,
      created_at: r.created_at,
    };
  });
}
