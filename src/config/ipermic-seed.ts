export const IPERMIC = {
  name: "Institut Panafricain d'Études et de Recherche sur les Médias, l'Information et la Communication (IPERMIC)",
  shortName: "IPERMIC",
  country: "Burkina Faso",
  city: "Ouagadougou",
};

export const IPERMIC_TEACHERS: {
  name: string;
  modules: { title: string; code?: string }[];
}[] = [
  // ── Profs déjà existants (t1–t17) ───────────────────────────────────────
  {
    name: "Dr KONSIMBO",
    modules: [{ title: "Journalisme numérique", code: "1NUM16" }],
  },
  {
    name: "M. Moussa Sawadogo",
    modules: [{ title: "Photojournalisme", code: "2PHO16" }],
  },
  {
    name: "M. BOUKARE",
    modules: [{ title: "Journalisme reporter d'images", code: "3NUM16" }],
  },
  {
    name: "Pr GOUBA F.",
    modules: [{ title: "Relations presses", code: "2CMO14" }],
  },
  {
    name: "Dr N'DO",
    modules: [{ title: "Stratégie marketing", code: "1MKT17" }],
  },
  {
    name: "M. BAYALA",
    modules: [
      {
        title: "Management des agences de communication",
        code: "1MGT16",
      },
    ],
  },
  {
    name: "Dr BATCHO",
    modules: [{ title: "Plan de communication", code: "2CMO15" }],
  },
  {
    name: "Dr BOUGAIRE",
    modules: [
      { title: "Stratégies et plan de communication", code: "2CPD12" },
    ],
  },
  {
    name: "Dr KAOUANE",
    modules: [{ title: "Analyse des produits CPD", code: "2CPD13" }],
  },
  {
    name: "M. DIPAMA",
    modules: [
      { title: "Pratiques de communication numérique", code: "2NUM12" },
    ],
  },
  {
    name: "Dr KABORE Lacina",
    modules: [
      { title: "Médias et publics", code: "2CJO15" },
      {
        title:
          "Aspects juridiques et déontologiques de l'information et de la communication",
        code: "3CJO15",
      },
    ],
  },
  {
    name: "Dr ZIO",
    modules: [{ title: "Statistiques descriptives", code: "2MTH11" }],
  },
  {
    name: "M. GANAME Moctar",
    modules: [{ title: "Gestion des ressources humaines", code: "1MGT11" }],
  },
  {
    name: "Dr ZOUNGRANA Guy",
    modules: [{ title: "Gestion de projets", code: "2MGT11" }],
  },
  {
    name: "Pr BALIMA",
    modules: [{ title: "Socio-économie des médias", code: "1CJO15" }],
  },
  {
    name: "Dr OUATTARA Siaka",
    modules: [{ title: "Techniques d'enquêtes", code: "1ROP11" }],
  },
  {
    name: "Dr Emile BAZYOMO",
    modules: [
      { title: "Communication des organisations" },
      { title: "Éducation aux médias et à l'information" },
      {
        title: "Communication interne et externe des organisations",
      },
    ],
  },
  // ── Nouveaux profs — Curricula CE 2026-2027 (t18–t24) ───────────────────
  {
    // Relations publiques (pendant que Pr GOUBA F. enseigne Relations presses)
    name: "M. OUEDRAOGO A.",
    modules: [{ title: "Relations publiques", code: "1CMO14" }],
  },
  {
    name: "Dr SOME",
    modules: [
      { title: "Conception et analyse des produits CMO", code: "1CMO15" },
    ],
  },
  {
    name: "M. TRAORE B.",
    modules: [{ title: "Relations clients", code: "2MKT16" }],
  },
  {
    name: "M. KABORE Y.",
    modules: [{ title: "Nouveaux médias", code: "1NUM12" }],
  },
  {
    name: "Dr SAWADOGO M.",
    modules: [
      {
        title: "Méthodologie de la rédaction du rapport de fin de cycle",
        code: "1MDR12",
      },
      { title: "Présentation du projet de rapport", code: "2MDR12" },
    ],
  },
  {
    name: "M. COULIBALY",
    modules: [
      { title: "Stage en entreprise", code: "1ROP12" },
      {
        title: "Rédaction et soutenance du rapport de fin de cycle",
        code: "2ROP12",
      },
    ],
  },
  {
    name: "Dr ZONGO",
    modules: [{ title: "Création publicitaire", code: "2MKT17" }],
  },
];
