import {
  Teacher,
  Institution,
  Course,
  TeacherAffiliation,
  Review,
} from "@/types/database";
import { VerificationRequestWithDetails } from "./verifications";
import { IPERMIC, IPERMIC_TEACHERS } from "@/config/ipermic-seed";

export const IPERMIC_INSTITUTION_ID = "inst-ipermic";

export const IPERMIC_INSTITUTION: Institution = {
  id: IPERMIC_INSTITUTION_ID,
  name: IPERMIC.name,
  country: IPERMIC.country,
  city: IPERMIC.city,
  created_by: null,
};

// 17 Enseignants réels de l'IPERMIC (is_demo = false, status = 'unclaimed', created_by = null, 0 avis)
export const IPERMIC_SEEDED_TEACHERS: Teacher[] = IPERMIC_TEACHERS.map(
  (t, index) => ({
    id: `ipermic-t${index + 1}`,
    full_name: t.name,
    created_by: null,
    claimed_by: null,
    status: "unclaimed",
    is_demo: false,
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
  })
);

export const IPERMIC_SEEDED_AFFILIATIONS: TeacherAffiliation[] = IPERMIC_SEEDED_TEACHERS.map(
  (t, index) => ({
    id: `ipermic-aff-${index + 1}`,
    teacher_id: t.id,
    institution_id: IPERMIC_INSTITUTION_ID,
    start_year: null,
    end_year: null,
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
  })
);

let courseCounter = 1;
export const IPERMIC_SEEDED_COURSES: Course[] = IPERMIC_TEACHERS.flatMap(
  (t, tIndex) => {
    const teacherId = `ipermic-t${tIndex + 1}`;
    return t.modules.map((m) => {
      const filiereCode = m.code ? m.code.slice(1, 4) : null;
      return {
        id: `ipermic-c-${courseCounter++}`,
        teacher_id: teacherId,
        institution_id: IPERMIC_INSTITUTION_ID,
        name: m.title,
        code: m.code || null,
        filiere_code: filiereCode,
        confirmed: false,
        created_by: null,
        created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
      };
    });
  }
);

export const DEMO_INSTITUTIONS: Institution[] = [
  IPERMIC_INSTITUTION,
  {
    id: "inst-1",
    name: "Université Paris 1 Panthéon-Sorbonne",
    country: "France",
    city: "Paris",
    created_by: null,
  },
  {
    id: "inst-2",
    name: "Sorbonne Université",
    country: "France",
    city: "Paris",
    created_by: null,
  },
  {
    id: "inst-3",
    name: "Université de Montréal",
    country: "Canada",
    city: "Montréal",
    created_by: null,
  },
  {
    id: "inst-4",
    name: "Université Cheikh Anta Diop",
    country: "Sénégal",
    city: "Dakar",
    created_by: null,
  },
];

export const DEMO_TEACHERS: Teacher[] = [
  ...IPERMIC_SEEDED_TEACHERS,
  {
    id: "teach-1",
    full_name: "Jean Dupont",
    created_by: "system",
    claimed_by: null,
    status: "unclaimed",
    is_demo: true,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: "teach-2",
    full_name: "Pr. Claire Fontaine",
    created_by: "system",
    claimed_by: "demo-teacher",
    status: "verified",
    is_demo: true,
    created_at: new Date(Date.now() - 86400000 * 20).toISOString(),
  },
  {
    id: "teach-3",
    full_name: "Thomas Dubois",
    created_by: "system",
    claimed_by: null,
    status: "unclaimed",
    is_demo: true,
    created_at: new Date(Date.now() - 86400000 * 12).toISOString(),
  },
];

export const DEMO_AFFILIATIONS: TeacherAffiliation[] = [
  ...IPERMIC_SEEDED_AFFILIATIONS,
  {
    id: "aff-1",
    teacher_id: "teach-1",
    institution_id: "inst-1",
    start_year: 2021,
    end_year: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "aff-2",
    teacher_id: "teach-2",
    institution_id: "inst-2",
    start_year: 2017,
    end_year: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "aff-3",
    teacher_id: "teach-3",
    institution_id: "inst-3",
    start_year: 2020,
    end_year: null,
    created_at: new Date().toISOString(),
  },
];

export const DEMO_COURSES: Course[] = [
  ...IPERMIC_SEEDED_COURSES,
  {
    id: "course-1",
    teacher_id: "teach-1",
    institution_id: "inst-1",
    name: "Droit constitutionnel",
    confirmed: false,
    created_by: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "course-2",
    teacher_id: "teach-1",
    institution_id: "inst-1",
    name: "Histoire des institutions politiques",
    confirmed: false,
    created_by: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "course-3",
    teacher_id: "teach-2",
    institution_id: "inst-2",
    name: "Physique quantique L3",
    confirmed: true,
    created_by: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "course-4",
    teacher_id: "teach-3",
    institution_id: "inst-3",
    name: "Gestion financière internationale",
    confirmed: false,
    created_by: null,
    created_at: new Date().toISOString(),
  },
];

export const DEMO_REVIEWS: Review[] = [
  {
    id: "rev-1",
    teacher_id: "teach-2",
    course_id: "course-3",
    author_id: "user-student-1",
    rating: 5,
    comment:
      "Excellente pédagogue, cours très structuré et explications limpides même sur les points complexes.",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: null,
  },
  {
    id: "rev-2",
    teacher_id: "teach-2",
    course_id: "course-3",
    author_id: "user-student-2",
    rating: 4,
    comment:
      "Très bon niveau d'exigence, disponible après les cours pour répondre aux questions.",
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
    updated_at: null,
  },
  {
    id: "rev-3",
    teacher_id: "teach-1",
    course_id: "course-1",
    author_id: "demo-student",
    rating: 3,
    comment:
      "Cours intéressant mais le rythme est un peu trop rapide sur les travaux dirigés.",
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    updated_at: null,
  },
  {
    id: "rev-4",
    teacher_id: "teach-3",
    course_id: "course-4",
    author_id: "user-student-3",
    rating: 2,
    comment:
      "Supports de cours rarement mis à jour et notation assez sévère sans explications.",
    created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
    updated_at: null,
  },
];

const STUDENT_DOCUMENT_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="850" viewBox="0 0 600 850">
  <rect width="600" height="850" fill="%23f9fafb" stroke="%23d1d5db" stroke-width="2"/>
  <rect x="40" y="40" width="520" height="90" fill="%231F4E8C" rx="6"/>
  <text x="300" y="80" font-family="sans-serif" font-size="20" font-weight="bold" fill="%23ffffff" text-anchor="middle">ATTESTATION D'INSCRIPTION ACADÉMIQUE</text>
  <text x="300" y="110" font-family="sans-serif" font-size="14" fill="%23E0ECFB" text-anchor="middle">Année Académique 2026-2027</text>
  <text x="60" y="180" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23111827">Établissement :</text>
  <text x="200" y="180" font-family="sans-serif" font-size="14" fill="%23374151">Université Paris 1 Panthéon-Sorbonne</text>
  <text x="60" y="220" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23111827">Nom &amp; Prénom :</text>
  <text x="200" y="220" font-family="sans-serif" font-size="14" fill="%23374151">Alexandre Martin</text>
  <text x="60" y="260" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23111827">N° Étudiant :</text>
  <text x="200" y="260" font-family="sans-serif" font-size="14" font-family="monospace" fill="%231F4E8C">ETU-2026-98745</text>
  <text x="60" y="300" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23111827">Filière / Cycle :</text>
  <text x="200" y="300" font-family="sans-serif" font-size="14" fill="%23374151">Master 1 Droit Public Général</text>
  <line x1="40" y1="360" x2="560" y2="360" stroke="%23e5e7eb" stroke-width="2"/>
  <rect x="60" y="400" width="480" height="180" fill="%23ffffff" stroke="%23e5e7eb" rx="4"/>
  <text x="80" y="435" font-family="sans-serif" font-size="13" font-weight="bold" fill="%234b5563">Cours et modules inscrits pour le semestre :</text>
  <text x="100" y="475" font-family="sans-serif" font-size="13" fill="%23111827">• Droit constitutionnel approfondi</text>
  <text x="100" y="515" font-family="sans-serif" font-size="13" fill="%23111827">• Histoire des institutions politiques contemporaines</text>
  <text x="100" y="555" font-family="sans-serif" font-size="13" fill="%23111827">• Contentieux administratif</text>
  <circle cx="480" cy="720" r="45" fill="none" stroke="%231F4E8C" stroke-width="3" stroke-dasharray="5 3"/>
  <text x="480" y="715" font-family="sans-serif" font-size="11" font-weight="bold" fill="%231F4E8C" text-anchor="middle">SCOLARITÉ</text>
  <text x="480" y="730" font-family="sans-serif" font-size="9" fill="%231F4E8C" text-anchor="middle">PARIS 1</text>
  <text x="60" y="780" font-family="sans-serif" font-size="11" fill="%239ca3af">Document officiel à usage de justification d'inscription.</text>
</svg>`;

const TEACHER_DOCUMENT_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="%23ffffff" stroke="%23126443" stroke-width="3" rx="8"/>
  <rect x="20" y="20" width="560" height="60" fill="%23126443" rx="4"/>
  <text x="300" y="55" font-family="sans-serif" font-size="18" font-weight="bold" fill="%23ffffff" text-anchor="middle">CARTE PROFESSIONNELLE D'ENSEIGNANT-CHERCHEUR</text>
  <rect x="40" y="110" width="120" height="150" fill="%23f3f4f6" stroke="%23d1d5db"/>
  <text x="100" y="190" font-family="sans-serif" font-size="12" fill="%239ca3af" text-anchor="middle">[Photo Enseignant]</text>
  <text x="190" y="135" font-family="sans-serif" font-size="13" font-weight="bold" fill="%23374151">Nom :</text>
  <text x="280" y="135" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23111827">DUPONT</text>
  <text x="190" y="170" font-family="sans-serif" font-size="13" font-weight="bold" fill="%23374151">Prénom :</text>
  <text x="280" y="170" font-family="sans-serif" font-size="14" fill="%23111827">Jean</text>
  <text x="190" y="205" font-family="sans-serif" font-size="13" font-weight="bold" fill="%23374151">Établissement :</text>
  <text x="280" y="205" font-family="sans-serif" font-size="13" fill="%23111827">Université Paris 1 Panthéon-Sorbonne</text>
  <text x="190" y="240" font-family="sans-serif" font-size="13" font-weight="bold" fill="%23374151">Matricule :</text>
  <text x="280" y="240" font-family="sans-serif" font-size="13" font-family="monospace" fill="%23126443">ENS-P1-44821</text>
  <text x="40" y="360" font-family="sans-serif" font-size="11" fill="%236b7280">Délivré par le Ministère de l'Enseignement Supérieur et de la Recherche.</text>
</svg>`;

export const DEMO_VERIFICATIONS: VerificationRequestWithDetails[] = [
  {
    id: "req-demo-teacher-verified",
    user_id: "demo-teacher",
    user_name: "Pr. Claire Fontaine",
    user_email: "claire.fontaine@sorbonne-universite.fr",
    type: "teacher_identity",
    institution_id: "inst-2",
    institution_name: "Sorbonne Université",
    teacher_id: "teach-2",
    teacher_name: "Pr. Claire Fontaine",
    file_path: "verification-documents/demo-teacher/carte_pro_fontaine.jpg",
    file_name: "carte_pro_fontaine.jpg",
    file_data_url: TEACHER_DOCUMENT_SVG,
    status: "approved",
    admin_note: "Carte professionnelle validée et cours confirmés avec l'annuaire de la Sorbonne.",
    reviewed_by: "demo-admin",
    reviewed_at: new Date(Date.now() - 86400000 * 10).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 11).toISOString(),
  },
  {
    id: "req-demo-student-pending",
    user_id: "demo-student",
    user_name: "Alexandre Martin",
    user_email: "etudiant.demo@exemple.com",
    type: "student_enrollment",
    institution_id: "inst-1",
    institution_name: "Université Paris 1 Panthéon-Sorbonne",
    teacher_id: null,
    file_path: "verification-documents/demo-student/attestation_alexandre_martin.pdf",
    file_name: "attestation_inscription_2026_alexandre_martin.pdf",
    file_data_url: STUDENT_DOCUMENT_SVG,
    status: "pending",
    admin_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: "req-demo-teacher-pending",
    user_id: "demo-teacher",
    user_name: "Jean Dupont",
    user_email: "professeur.demo@exemple.com",
    type: "teacher_identity",
    institution_id: "inst-1",
    institution_name: "Université Paris 1 Panthéon-Sorbonne",
    teacher_id: "teach-1",
    teacher_name: "Jean Dupont",
    file_path: "verification-documents/demo-teacher/carte_professionnelle_dupont.jpg",
    file_name: "carte_professionnelle_dupont.jpg",
    file_data_url: TEACHER_DOCUMENT_SVG,
    status: "pending",
    admin_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    has_duplicate_claim: false,
    declared_affiliations: [
      {
        institution_name: "Université Paris 1 Panthéon-Sorbonne",
        start_year: 2021,
        end_year: null,
      },
    ],
    declared_courses: ["Droit constitutionnel", "Histoire des institutions politiques"],
  },
];

export function resetDemoData(): void {
  if (typeof window === "undefined") return;

  localStorage.setItem("profclass_data_institutions", JSON.stringify(DEMO_INSTITUTIONS));
  localStorage.setItem("profclass_data_teachers", JSON.stringify(DEMO_TEACHERS));
  localStorage.setItem("profclass_data_affiliations", JSON.stringify(DEMO_AFFILIATIONS));
  localStorage.setItem("profclass_data_courses", JSON.stringify(DEMO_COURSES));
  localStorage.setItem("profclass_data_reviews", JSON.stringify(DEMO_REVIEWS));
  localStorage.setItem("profclass_data_verifications", JSON.stringify(DEMO_VERIFICATIONS));
  localStorage.removeItem("profclass_events");
  localStorage.removeItem("profclass_waitlist");
}
