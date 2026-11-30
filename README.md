# NOM_PROVISOIRE — Plateforme d’avis vérifiés sur les enseignants

MVP complet d’une plateforme web ouverte à tous les pays où les étudiants notent et commentent leurs enseignants sur la base de pièces justificatives réelles (attestation d’inscription étudiante et justificatif professionnel de l’enseignant).

Principe fondateur : **La confiance repose sur des pièces, pas sur des déclarations.**

---

## 1. Stack technique
- **Framework** : Next.js 15 (App Router), React 19, TypeScript
- **Design System** : Conforme aux spécifications S4 (Fraunces pour les titres, Inter pour le corps, tokens CSS natifs, micro-interactions soignées)
- **Base de données & Auth** : Supabase (PostgreSQL, Row Level Security, Auth e-mail/mot de passe, Storage privé pour les pièces justificatives) avec mode local synchrone / démo intégré
- **Hébergement cible** : Vercel
- **Mobile First** : Optimisé dès 375 px de largeur d’écran (touch targets ≥ 44 px, tiroir mobile, cartes flexibles)

---

## 2. Variables d’environnement

Déclarer ces variables dans le fichier `.env.local` (ou dans l’interface Vercel) :

```bash
# Supabase (côté navigateur)
NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre-cle-anonyme-publique

# Supabase (côté serveur UNIQUEMENT, JAMAIS exposée au client)
SUPABASE_SERVICE_ROLE_KEY=votre-cle-service-role-secrete

# Administration sécurisée
ADMIN_EMAIL=admin@example.com
ADMIN_PATH=admin-secret-gate

# URL publique de l'application
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Sécurité** : `SUPABASE_SERVICE_ROLE_KEY` ne doit jamais porter le préfixe `NEXT_PUBLIC_` et n’est lue que côté serveur.

---

## 3. URLs de redirection d’authentification (Supabase Auth)

Dans le tableau de bord Supabase (**Authentication > URL Configuration**) :

### En développement :
- **Site URL** : `http://localhost:3000`
- **Redirect URLs** :
  - `http://localhost:3000/**`
  - `http://localhost:3000/compte`
  - `http://localhost:3000/connexion`

### En production (Vercel) :
- **Site URL** : `https://votre-domaine.vercel.app`
- **Redirect URLs** :
  - `https://votre-domaine.vercel.app/**`
  - `https://votre-domaine.vercel.app/compte`
  - `https://votre-domaine.vercel.app/connexion`

---

## 4. Déploiement de la base de données (Supabase)

1. Créer un nouveau projet sur [supabase.com](https://supabase.com).
2. Ouvrir le **SQL Editor**.
3. Exécuter dans l'ordre les scripts SQL situés dans le dossier `supabase/migrations/` :
   - `20260101000000_phase1_init.sql` : Tables principales, politiques RLS, triggers d'horodatage, bucket privé `verification-documents`.
   - `20260101000001_demo_accounts.sql` : Comptes démo et données d'amorçage.

---

## 5. Comptes de démonstration préconfigurés

Pour faciliter la présentation en direct, trois comptes démo sont immédiatement opérationnels (avec boutons de connexion en 1 clic sur `/connexion`) :

| Rôle | Adresse e-mail | Mot de passe | Usage démonstration |
|---|---|---|---|
| **Étudiant** | `etudiant.demo@exemple.com` | `MotDePasse123!` | Test du dépôt d'attestation, saisie, modification et suppression d'avis anonymisés. |
| **Enseignant** | `professeur.demo@exemple.com` | `MotDePasse123!` | Test de la revendication en 3 étapes, déclaration d'affiliations et confirmation de cours. |
| **Administrateur** | `admin@example.com` | `MotDePasse123!` | Examen des pièces justificatives, approbation/refus motivé, gestion des fiches et réinitialisation. |

---

## 6. Scénario de démonstration en direct (5 minutes chrono)

Ce scénario pas à pas permet de démontrer l’intégralité des fonctionnalités du MVP en direct devant un public :

### Minute 1 : Accueil et recherche transparente (Visiteur)
1. **Accueil (`/`)** : Présentation de la proposition de valeur (« La confiance repose sur des pièces, pas sur des déclarations »).
2. **Exemple d’avis vérifié** : Montrer la carte d'exemple arborant le badge vert « Avis vérifié » et la mention d'anonymat strict (« Étudiante · Sorbonne Université »).
3. **Recherche instantanée** : Cliquer sur la suggestion `Jean Dupont` ou taper son nom dans la barre de recherche (recherche en direct avec debounce de 250 ms).
4. **Fiche non confirmée** : Ouvrir la fiche de Jean Dupont. Constater l'avertissement transparent (bannière jaune S4/S7 : *« Cette fiche a été créée par un étudiant et n’a pas encore été confirmée par l’enseignant »*).

### Minute 2 : Expérience Étudiant & Recalcul en direct
1. **Connexion** : Se rendre sur `/connexion` et cliquer sur « Compte démo Étudiant (Alexandre Martin) ».
2. **Espace personnel (`/compte`)** : Montrer le statut « En attente de vérification » avec l'attestation universitaire déposée pour Paris 1 Panthéon-Sorbonne.
3. **Dépôt d’avis** : Revenir sur la fiche de Jean Dupont. Choisir le cours « Droit constitutionnel », sélectionner 4 étoiles et saisir un commentaire.
4. **Validation immédiate** : Cliquer sur « Publier mon avis » : la note moyenne et la distribution par étoiles sont recalculées instantanément sans recharger la page. L'avis est affiché sous le nom « Étudiant(e) · Université Paris 1 Panthéon-Sorbonne ».

### Minute 3 : Revendication par l'Enseignant
1. **Connexion Enseignant** : Se déconnecter, puis se connecter en 1 clic avec le « Compte démo Enseignant ».
2. **Revendication de fiche** : Sur la fiche de Jean Dupont, cliquer sur le bouton secondaire « C’est moi : revendiquer cette fiche ».
3. **Parcours en 3 étapes** :
   - *Étape 1 (Identité)* : Vérification du nom et de la civilité.
   - *Étape 2 (Déclarations)* : Déclaration des universités de rattachement et confirmation des cours enseignés (cocher « Droit constitutionnel »).
   - *Étape 3 (Justificatif)* : Chargement d'une carte professionnelle officielle (PDF/JPG/PNG max 5 Mo) avec case de consentement.
4. **Soumission** : Validation de la demande. La fiche passe au statut « Revendication en cours » pour bloquer toute usurpation ou doublon.

### Minute 4 : Console d’Administration et vérification des pièces
1. **Connexion Admin** : Se connecter avec `admin@example.com`.
2. **Accès sécurisé** : Ouvrir la route secrète `/${ADMIN_PATH}` (`/admin-secret-gate`). Un visiteur ou étudiant essayant ce chemin reçoit un 404/403 côté serveur.
3. **File de vérification** :
   - Voir la file des dossiers en attente, triés du plus ancien au plus récent.
   - Cliquer sur « Examiner » pour Alexandre Martin : visualiser l'attestation d'inscription (rendu officiel haute fidélité), saisir une note de validation et cliquer sur « Approuver la vérification ».
   - Cliquer sur « Examiner » pour la revendication de Jean Dupont : contrôler la carte professionnelle et les cours cochés, puis cliquer sur « Approuver la vérification ».
4. **Fonctionnalité Bientôt disponible** :
   - Sur l'encart « Analyse automatique des documents : bientôt disponible », cliquer sur « Me prévenir ». Saisir une adresse e-mail pour enregistrer l'intérêt sans bloquer l'interface.

### Minute 5 : Recoupement de confiance et Réinitialisation
1. **Vérification du recoupement** : Retourner sur la fiche publique de Jean Dupont :
   - La bannière d'avertissement jaune a **automatiquement disparu**.
   - L'enseignant arbore désormais le badge bouclier vert « Professeur vérifié ».
   - L'avis d'Alexandre Martin s'est **automatiquement transformé en « Avis vérifié » (badge vert bouclier avec coche)** car le recoupement à 3 niveaux est validé (étudiant vérifié + professeur vérifié + cours confirmé).
2. **Boutons Bientôt disponible** : Montrer les options « Signaler cet avis » et « Droit de réponse de l'enseignant » qui ouvrent la modale d'alerte future.
3. **Réinitialisation en 1 clic** : Retourner sur la console d'administration et cliquer sur « Réinitialiser les données de démo ». La base locale est remise dans son état initial immaculé, prête pour une nouvelle présentation.

---

## 7. Critères d’acceptation vérifiés

- [x] **Phase 1 : Fondations** : Design system S4 complet, typographie Fraunces/Inter, disposition mobile-first 375 px, schémas SQL & RLS stricts, routes protégées et cookie serveur.
- [x] **Phase 2 : Flux principal** : Recherche avec debounce 250 ms, détection anti-doublon en direct, fiche enseignant avec bannière transparente, étoiles tabulaires et recalcul sans rechargement, anonymat strict des avis.
- [x] **Phase 3 : Vérification et Administration** : Dépôt d'attestation étudiante sur `/compte`, revendication de fiche enseignant en 3 étapes, console d'administration avec file d'attente, prévisualisation sécurisée de justificatifs, approbation atomique et refus motivé obligatoire.
- [x] **Phase 4 : Finition et Démonstration** : Page d'accueil soignée avec suggestions animées et carte d'exemple, modales « Bientôt disponible » pour signalement et droit de réponse, suivi d'événements clés, données de démo complètes et bouton de réinitialisation sans résidu.

---

## 8. Lancement en développement et en production

### Développement
```bash
npm run dev
```
Accessible sur `http://localhost:3000` (ou `npm run dev -- --host 0.0.0.0` pour exposer sur le réseau local).

### Production
```bash
npm run build
npm start
```

> **Conflit de port (`EADDRINUSE` sur le port 3000)** : Si un serveur de développement ou une ancienne instance Node occupe déjà le port 3000, arrêtez-le avant de lancer `npm start` (sous Windows PowerShell : `Get-Process node | Stop-Process -Force` ou arrêter uniquement le processus concerné avec `Stop-Process -Id <PID>`). En cas de cache `.next` corrompu après modification de composants, supprimez le dossier `.next` avant de relancer `npm run build`.
