# Architecture & Design System — NOM_PROVISOIRE (ProfClass MVP)

Ce document recense l’ensemble des fichiers construits pour le MVP ainsi que le système de design appliqué dans l’application.

---

## 1. Stack technique (`package.json`)

- **Framework** : Next.js 15 (`^15.1.7`, App Router) + React 19 (`^19.0.0`) + TypeScript (`^5.7.3`)
- **Style** : Tailwind CSS (`^3.4.17`) + variables CSS natives (`src/app/globals.css`, `tailwind.config.ts`)
- **Icônes** : `lucide-react` (`^1.16.0`)
- **Backend / Auth / Storage** : Supabase (`@supabase/supabase-js` `^2.49.1`, `@supabase/ssr` `^0.5.2`) avec mode démonstration local intégré
- **Polices** : Google Fonts `Fraunces` (600, 700) et `Inter` (400, 500, 600) chargées via `next/font/google` dans `src/app/layout.tsx`

---

## 2. Ce qui a été construit (Arborescence)

### Configuration & Contenu
- `src/config/site.ts` — Configuration centrale (`siteConfig.name = "NOM_PROVISOIRE"`, `description`, `url`, `adminPath`, `adminEmail`)
- `src/config/demo-accounts.ts` — Comptes de démonstration préconfigurés (Étudiant, Enseignant, Administrateur)
- `src/content/fr.ts` — Textes et libellés centralisés en français
- `src/types/database.ts` — Types TypeScript du modèle de données
- `src/middleware.ts` — Middleware Next.js (protection et routage)

### Pages (`src/app/`)
| Route | Fichier(s) | Rôle |
|---|---|---|
| `/` | `src/app/page.tsx` | Accueil public, recherche rapide, carte d'exemple vérifiée, fonctionnement |
| `/recherche` | `src/app/recherche/page.tsx` | Recherche d'enseignants et résultats |
| `/enseignants/nouveau` | `src/app/enseignants/nouveau/page.tsx` | Création d'une fiche enseignant (utilisateur connecté) |
| `/enseignants/:id` | `src/app/enseignants/[id]/page.tsx` | Fiche enseignant, note moyenne, avis et bannière transparente |
| `/enseignants/:id/revendiquer` | `src/app/enseignants/[id]/revendiquer/page.tsx` | Parcours de revendication en 3 étapes (enseignant connecté) |
| `/connexion` | `src/app/connexion/page.tsx` | Connexion e-mail/mot de passe + boutons démo 1 clic |
| `/inscription` | `src/app/inscription/page.tsx` | Inscription avec choix du rôle (étudiant ou enseignant) |
| `/mot-de-passe-oublie` | `src/app/mot-de-passe-oublie/page.tsx` | Réinitialisation du mot de passe |
| `/compte` | `src/app/compte/page.tsx` | Espace personnel : statut de vérification, dépôt de document, avis |
| `/mentions-legales` | `src/app/mentions-legales/page.tsx` | Mentions légales et crédits |
| `/${ADMIN_PATH}` | `src/app/[adminSlug]/page.tsx`, `src/app/[adminSlug]/admin-dashboard.tsx` | Console d'administration sécurisée (validation/refus des pièces, démo reset) |
| 404 | `src/app/not-found.tsx` | Page 404 personnalisée |

### Composants (`src/components/`)
**Mise en page (`src/components/layout/`)**
- `header.tsx` — En-tête collant (logo, recherche, navigation, menu compte, tiroir mobile)
- `footer.tsx` — Pied de page (« Tous droits réservés », lien mentions légales)
- `container.tsx` — Conteneur centré (`max-width: 1120px`, marges responsive)

**Interface (`src/components/ui/`)**
- `logo.tsx` — Emplacement `<Logo />` affichant `siteConfig.name` en Fraunces 700 (`LOGO_A_FOURNIR`)
- `button.tsx` — Boutons (variantes primaire, secondaire, discret ; tailles ; états survol, désactivé, chargement)
- `input.tsx` — Champs de formulaire (hauteur 44 px, label, aide, erreur accessible)
- `card.tsx` — Cartes avec bordure, ombre `--shadow-1` et micro-interaction au survol
- `badge.tsx` — Pastilles de statut (« Avis vérifié », « Étudiant vérifié », « Non vérifié », « Professeur vérifié »)
- `rating.tsx` — Étoiles de notation (affichage et saisie clavier/tactile ≥ 44 px)
- `warning-banner.tsx` — Bannière d'avertissement transparente (fiche non confirmée)
- `coming-soon-modal.tsx` — Modale « Bientôt disponible » (signalement, droit de réponse, analyse auto)
- `skeleton.tsx` — Squelettes de chargement
- `toast.tsx` — Notifications toast (`ToastProvider`)

### Données, Auth & Base de données
- `src/lib/auth/auth-context.tsx` — Contexte d'authentification (`AuthProvider`)
- `src/lib/supabase/client.ts` & `src/lib/supabase/server.ts` — Clients Supabase navigateur et serveur
- `src/lib/data/demo.ts` — Données et réinitialisation de démonstration
- `src/lib/data/teachers.ts` — Gestion des fiches enseignants et avis
- `src/lib/data/verifications.ts` — Gestion des dossiers et pièces justificatives
- `src/lib/data/events.ts` — Suivi d'événements clés
- `src/lib/data/waitlist.ts` — Enregistrement d'intérêt pour les fonctionnalités à venir
- `supabase/migrations/20260101000000_phase1_init.sql` — Schéma PostgreSQL, politiques RLS, triggers, bucket `verification-documents`
- `supabase/migrations/20260101000001_demo_accounts.sql` — Amorçage des comptes et données de démo

---

## 3. Design System (Implémenté dans `src/app/globals.css` et `tailwind.config.ts`)

Direction : **« Élégant et feutré, avec une chaleur humaine »** (thème clair uniquement).

### Palette de couleurs
| Token CSS | Valeur | Usage |
|---|---|---|
| `--color-bg` | `#F7F8FA` | Fond de page |
| `--color-surface` | `#FFFFFF` | Fond des cartes et surfaces |
| `--color-surface-raised` | `#FFFFFF` | Surfaces surélevées |
| `--color-border` | `#E3E7ED` | Bordures, séparateurs, étoiles vides |
| `--color-text` | `#14202E` | Texte principal |
| `--color-text-muted` | `#5B6776` | Texte secondaire |
| `--color-primary` | `#1F4E8C` | Couleur principale (bleu profond) |
| `--color-primary-hover` | `#183E70` | Survol des éléments primaires |
| `--color-on-primary` | `#FFFFFF` | Texte sur fond primaire |
| `--color-accent` | `#F2A33A` | Ambre (étoiles pleines, accents chaleureux) |
| `--color-on-accent` | `#14202E` | Texte sur fond accent |
| `--color-success` | `#167A52` | Vérification réussie (icône/texte) |
| `--color-success-bg` | `#E6F4EE` | Fond badge vérifié |
| `--color-warning-bg` | `#FFF4E0` | Fond bannière d'avertissement |
| `--color-warning-border` | `#F2A33A` | Bordure gauche bannière (4 px) |
| `--color-warning-text` | `#5A3B00` | Texte bannière d'avertissement |
| `--color-error` | `#C23B3B` | Erreurs |
| `--color-error-bg` | `#FBE9E9` | Fond erreur |
| `--color-neutral-badge-bg` | `#EEF1F5` | Fond badge « Non vérifié » |

### Typographie
- **Titres (`--font-display`)** : `"Fraunces", Georgia, serif`
  - `h1` : `2rem` (mobile) → `3rem` (`>= 768px`), graisse `700`, interlignage `1.2`
  - `h2` : `1.5rem` (mobile) → `2rem` (`>= 768px`), graisse `600`, interlignage `1.25`
  - `h3` : `1.25rem` (mobile) → `1.5rem` (`>= 768px`), graisse `600`, interlignage `1.3`
- **Corps (`--font-body`)** : `"Inter", system-ui, -apple-system, "Segoe UI", sans-serif`
  - Corps : `1rem`, interlignage `1.6`
  - Petit texte (`small`, `.text-small`) : `0.875rem`
  - Chiffres tabulaires (`.tabular-nums`) pour les notes

### Espacements, Formes & Points de rupture
- **Espacements (base 4 px)** : `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-6` (`24px`), `--space-8` (`32px`), `--space-12` (`48px`), `--space-16` (`64px`)
- **Rayons** : `--radius-sm` (`6px`), `--radius-md` (`12px`), `--radius-lg` (`20px`), `--radius-full` (`999px`)
- **Ombres** :
  - `--shadow-1` : `0 1px 2px rgba(20, 32, 46, 0.06), 0 1px 1px rgba(20, 32, 46, 0.04)`
  - `--shadow-2` : `0 8px 24px rgba(20, 32, 46, 0.1)`
- **Breakpoints (`tailwind.config.ts`)** : `sm: 480px`, `md: 768px`, `lg: 1024px`, `xl: 1120px` (`max-w-content: 1120px`)

### Mouvement & Accessibilité
- **Transitions** : `--ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`), `--dur-fast` (`150ms`), `--dur-base` (`300ms`), `--dur-slow` (`500ms`), automatiquement réduits à `0ms` sous `@media (prefers-reduced-motion: reduce)`.
- **Micro-interactions** : `.card-hover` (translation `-2px` et `--shadow-2` au survol) et `.animate-fade-in` (`fadeInUp` 12 px → 0).
- **Focus visible** : `:focus-visible` avec anneau `2px solid var(--color-primary)` et `outline-offset: 2px`.
