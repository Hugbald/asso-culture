# AssoCulture

Application communautaire privee pour une association culturelle de ~40 membres.
Remplace le groupe Facebook, WhatsApp et l'email par une plateforme unique, installable sur telephone (PWA).

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Frontend | Next.js 16 (App Router, React 19) |
| Styling | Tailwind CSS v4, mobile-first |
| Backend | Supabase (Auth, PostgreSQL, Storage, Real-time) |
| Langage | TypeScript |
| Deploiement | Vercel + Supabase Cloud |

## Fonctionnalites implementees

### Phase 1 — Fondations (US 1.1 a 1.4)

- [x] Authentification email/mot de passe (Supabase Auth)
- [x] 3 roles : admin, organisateur, membre
- [x] Invitation de membres par email (admin)
- [x] Gestion des roles depuis la page d'administration
- [x] Profil utilisateur editable (nom, bio, avatar)
- [x] Annuaire des membres avec recherche
- [x] Layout responsive avec navbar et menu mobile

### Phase 2 — Fil d'actualites (US 2.1 a 2.4)

- [x] Publication d'annonces (admin/organisateur) et de questions (tous)
- [x] Upload d'images sur les publications (Supabase Storage)
- [x] Fil d'actualites chronologique sur la page d'accueil
- [x] Reactions (like) et commentaires sur les publications
- [x] Suppression de posts/commentaires (auteur + admin)

### Phase 3 — Sondages flexibles (US 3.1 a 3.4, 3.6)

- [x] Creation de sondages multi-questions (admin/organisateur)
- [x] 4 types de questions : choix de dates, choix multiples, oui/non, texte libre
- [x] Interface de reponse mobile-friendly avec pre-remplissage
- [x] Resultats en temps reel avec barres de progression et listes nominatives
- [x] Cloture de sondage et liste des non-repondants

### Phase 4 — Evenements weekends (US 4.1 a 4.5)

- [x] Creation d'evenements avec nuitees et repas configurables
- [x] Auto-generation des creneaux a partir des dates
- [x] Inscription detaillee (choix nuitees + repas par membre)
- [x] Modification et annulation d'inscription
- [x] Tableau recapitulatif : barres de progression par creneau, liste nominative, tableau croise
- [x] Vue calendrier mensuel interactif
- [x] Prochains evenements affiches sur la page d'accueil

### Transversal

- [x] Permissions admin completes (RLS + server actions + UI)
- [x] PWA installable (manifest.json)
- [x] Protection des routes via proxy (Next.js 16)

## Structure du projet

```
asso-culture/
├── docs/                          # Documentation produit
│   └── PRODUCT_PLAN.md            # Plan produit complet (personas, US, phases)
├── public/
│   └── manifest.json              # Manifest PWA
├── src/
│   ├── app/
│   │   ├── (app)/                 # Pages authentifiees
│   │   │   ├── page.tsx           # Accueil (fil + evenements)
│   │   │   ├── profil/            # Page profil
│   │   │   ├── annuaire/          # Annuaire des membres
│   │   │   ├── inviter/           # Invitation + gestion des roles (admin)
│   │   │   ├── posts/             # Actions CRUD publications
│   │   │   ├── sondages/          # Liste, creation, detail sondages
│   │   │   └── evenements/        # Liste, creation, detail evenements
│   │   ├── login/                 # Page de connexion
│   │   ├── signup/                # Page d'inscription
│   │   └── auth/callback/         # Callback OAuth Supabase
│   ├── components/                # Composants reutilisables
│   ├── lib/
│   │   ├── supabase/              # Clients Supabase (browser, server, admin, middleware)
│   │   └── types.ts               # Types TypeScript
│   └── proxy.ts                   # Proxy d'authentification (Next.js 16)
├── supabase/
│   └── migrations/                # Migrations SQL
│       ├── 001_initial_schema.sql
│       ├── 002_storage_post_images.sql
│       ├── 003_admin_full_access.sql
│       └── 004_grant_table_permissions.sql
└── package.json
```

## Demarrage rapide

### Prerequis

- Node.js 18+
- Un projet [Supabase](https://supabase.com) (gratuit)

### Installation

```bash
git clone https://github.com/Hugbald/asso-culture.git
cd asso-culture
npm install
```

### Configuration

Creer un fichier `.env.local` :

```env
NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre-anon-key
SUPABASE_SERVICE_ROLE_KEY=votre-service-role-key
```

### Base de donnees

Executer les migrations dans le SQL Editor de Supabase, dans l'ordre :

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_storage_post_images.sql`
3. `supabase/migrations/003_admin_full_access.sql`
4. `supabase/migrations/004_grant_table_permissions.sql`

### Lancement

```bash
npm run dev
```

L'application est accessible sur http://localhost:3000.

### Premier admin

Apres avoir cree votre compte via `/signup`, executez dans le SQL Editor :

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'votre@email.fr';
```

## Prochaines etapes

- [ ] **Phase 5** — Covoiturage (conducteurs/passagers, attribution admin)
- [ ] **Phase 6** — Notifications push et PWA complete
- [ ] **Phase 7** — Tests, deploiement Vercel, onboarding
