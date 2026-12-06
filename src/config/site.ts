export const siteConfig = {
  name: "Evalprof",
  title: "Evalprof : évalue tes profs avec des avis vérifiés",
  description:
    "Evalprof est la plateforme où les étudiants notent et commentent leurs enseignants, avec des avis vérifiés",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  adminPath: process.env.ADMIN_PATH || "admin-secret-gate",
  adminEmail: process.env.ADMIN_EMAIL || "bfstarsfilm@gmail.com",
  contactEmail: "contact@evalprof.com",
  domain: "evalprof.com",
  timezone: "Africa/Ouagadougou",
  defaultCountry: "Burkina Faso",
  RANKING_PRIOR: 3,
  RANKING_MIN_REVIEWS: 1,
  DOCUMENT_RETENTION_DAYS: 90,
};
