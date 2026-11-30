import { UserRole } from "@/types/database";

export interface DemoAccount {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  country: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: "etudiant.demo@exemple.com",
    password: "MotDePasse123!",
    fullName: "Alexandre Martin",
    role: "student",
    country: "France",
    description: "Compte étudiant pour tester la recherche, le dépôt et la modification d’avis.",
  },
  {
    email: "professeur.demo@exemple.com",
    password: "MotDePasse123!",
    fullName: "Pr. Claire Fontaine",
    role: "teacher",
    country: "France",
    description: "Compte enseignant pour tester la création et la revendication de fiche.",
  },
];
