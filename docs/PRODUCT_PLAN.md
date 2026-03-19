# Application Communautaire pour Association Culturelle

## Vision Produit (PO)

**Probleme** : Les membres d'une association culturelle de ~40 personnes utilisent aujourd'hui un groupe Facebook, WhatsApp et l'email pour communiquer et organiser des weekends. L'information est dispersee, les sondages sont approximatifs, la gestion des repas/nuitees/covoiturage est manuelle et source d'erreurs.

**Solution** : Une application privee, simple et centralisee, accessible sur web et mobile, qui devient LE point d'entree unique de la vie associative — remplacant le groupe Facebook.

**Proposition de valeur** : "Toute la vie de votre association dans votre poche."

---

## Personas

- **Marie, 55 ans** - Presidente (Admin). Publie les annonces, cree les evenements, gere les sondages et organise le covoiturage. Utilise surtout son telephone.
- **Thomas, 40 ans** - Organisateur. Cree des evenements et des sondages pour le groupe. A besoin de voir rapidement combien de personnes dorment et mangent.
- **Lucas, 32 ans** - Membre actif. Veut repondre vite aux sondages, s'inscrire aux weekends et savoir s'il a une place en covoiturage.
- **Sophie, 45 ans** - Membre occasionnelle. A besoin de notifications pour rester informee sans devoir "aller chercher" l'info. Pose parfois des questions au groupe.

---

## Roles utilisateurs

- **Admin** : Acces complet. Gere les membres, publie les annonces, cree evenements/sondages, organise le covoiturage.
- **Organisateur** : Peut creer des evenements et des sondages. Ne gere pas les membres.
- **Membre** : Consulte les annonces, repond aux sondages, s'inscrit aux evenements, pose des questions, commente.

---

## User Stories du MVP (v1)

### Epic 1 : Authentification et profils

- **US1.1** : En tant que membre, je peux me connecter avec mon email et mot de passe
- **US1.2** : En tant qu'admin, je peux inviter de nouveaux membres par email et leur attribuer un role (membre ou organisateur)
- **US1.3** : En tant que membre, je peux voir et modifier mon profil (nom, photo, bio)
- **US1.4** : En tant que membre, je peux consulter l'annuaire des membres de l'association

### Epic 2 : Fil d'actualites et discussions (remplace Facebook)

- **US2.1** : En tant qu'admin/organisateur, je peux publier une annonce (titre, texte, image optionnelle)
- **US2.2** : En tant que membre, je peux poser une question au groupe (post de type "question")
- **US2.3** : En tant que membre, je vois les publications les plus recentes en premier sur la page d'accueil
- **US2.4** : En tant que membre, je peux reagir (like) et commenter toute publication
- **US2.5** : En tant que membre, je recois une notification pour les nouvelles annonces

### Epic 3 : Sondages flexibles

- **US3.1** : En tant qu'admin/organisateur, je peux creer un sondage avec un ou plusieurs types de questions :
  - Choix de dates (type Doodle)
  - Choix multiples
  - Oui/Non
  - Texte libre
- **US3.2** : En tant que membre, je peux repondre a un sondage depuis mon telephone
- **US3.3** : En tant qu'admin/organisateur, je vois les resultats du sondage en temps reel (tableau recapitulatif)
- **US3.4** : En tant qu'admin/organisateur, je peux clore un sondage et publier le resultat
- **US3.5** : En tant que membre, je recois une notification quand un nouveau sondage est publie
- **US3.6** : En tant qu'admin/organisateur, je peux envoyer un rappel aux membres qui n'ont pas encore repondu

### Epic 4 : Evenements weekends

- **US4.1** : En tant qu'admin/organisateur, je peux creer un evenement weekend avec :
  - Titre, description, lieu
  - Date de debut (ex: vendredi soir) et date de fin (ex: dimanche soir)
  - Liste configurable des nuitees (ex: nuit du vendredi, nuit du samedi)
  - Liste configurable des repas (ex: diner vendredi, dejeuner samedi, diner samedi, brunch dimanche...)
- **US4.2** : En tant que membre, je peux m'inscrire a un evenement en precisant :
  - Quelles nuitees je dors sur place
  - A quels repas je participe
- **US4.3** : En tant qu'admin/organisateur, je vois un tableau recapitulatif :
  - Nombre de personnes par nuitee
  - Nombre de personnes par repas
  - Liste nominative pour chaque creneau
- **US4.4** : En tant que membre, je peux modifier mon inscription (changer mes nuitees/repas)
- **US4.5** : En tant que membre, je vois les prochains evenements dans un calendrier
- **US4.6** : En tant que membre, je recois un rappel avant un evenement auquel je suis inscrit

### Epic 5 : Covoiturage

- **US5.1** : En tant qu'admin, je peux activer le covoiturage pour un evenement
- **US5.2** : En tant que membre, je peux indiquer si je suis conducteur (avec nombre de places) ou passager
- **US5.3** : En tant qu'admin, je vois la liste des conducteurs et des passagers
- **US5.4** : En tant qu'admin, je peux attribuer des passagers a des conducteurs
- **US5.5** : En tant que membre, je vois mon attribution de covoiturage (avec qui je voyage)
- **US5.6** : En tant que membre, je recois une notification quand mon covoiturage est attribue

### Epic 6 : Notifications push (PWA)

- **US6.1** : En tant que membre, je recois des notifications push pour : nouvelles annonces, nouveaux sondages, rappels d'evenements, attribution covoiturage
- **US6.2** : En tant que membre, je peux configurer mes preferences de notifications
- **US6.3** : En tant que membre, je peux installer l'application sur mon telephone comme une app native (PWA)

---

## Modele de donnees (schema simplifie)

```
users
  ├── id, email, name, avatar, role (admin|organizer|member)

posts (annonces + questions)
  ├── id, author_id, type (announcement|question), title, content, image_url, created_at
  ├── comments[]  (id, author_id, content, created_at)
  └── reactions[] (id, author_id, type)

surveys (sondages)
  ├── id, author_id, title, description, status (open|closed), created_at
  ├── questions[] (id, type [date_poll|multiple_choice|yes_no|free_text], label, options[])
  └── responses[] (id, user_id, question_id, answer)

events (evenements weekends)
  ├── id, author_id, title, description, location, start_date, end_date
  ├── nights[]  (id, label, date)           -- ex: "Nuit du vendredi 14 mars"
  ├── meals[]   (id, label, date, type)     -- ex: "Diner samedi", "Brunch dimanche"
  ├── registrations[] (user_id, nights[], meals[])
  └── carpooling
       ├── drivers[]    (user_id, seats_available)
       ├── passengers[] (user_id)
       └── assignments[] (driver_id, passenger_id)
```

---

## Stack technique

```
Frontend (Web + Mobile)         Backend (BaaS)
┌─────────────────────┐        ┌─────────────────────┐
│  Next.js (React)    │        │  Supabase           │
│  + PWA installable  │───────>│  - Auth + Roles     │
│  + Tailwind CSS     │        │  - PostgreSQL       │
│  + Notifications API│        │  - Real-time (live) │
└─────────────────────┘        │  - Push notifs      │
                               │  - Storage (images) │
                               └─────────────────────┘
```

- **Next.js + PWA** : une seule codebase pour web ET mobile (installable sur telephone comme une app native, sans passer par les stores)
- **Supabase** : backend complet sans ecrire de code serveur (auth, base de donnees, notifications, stockage de fichiers). Gratuit pour 40 utilisateurs. Real-time natif pour les resultats de sondages en direct
- **Tailwind CSS** : design moderne rapidement, responsive mobile-first

---

## Phases de developpement

### Phase 1 - Fondations (Sprint 1-2)

- Initialisation du projet Next.js + Supabase
- Systeme d'authentification avec 3 roles (admin, organisateur, membre)
- Layout principal (navigation, header, menu mobile responsive)
- Profils membres + annuaire

### Phase 2 - Fil d'actualites et discussions (Sprint 3-4)

- CRUD des publications (annonces + questions)
- Upload d'images
- Commentaires et reactions
- Page d'accueil avec fil d'actualites

### Phase 3 - Sondages flexibles (Sprint 5-6)

- Creation de sondages multi-questions (dates, choix multiples, oui/non, texte libre)
- Interface de reponse mobile-friendly
- Tableau de resultats en temps reel
- Cloture de sondage + rappels

### Phase 4 - Evenements weekends (Sprint 7-8)

- Creation d'evenements avec nuitees et repas configurables
- Inscription detaillee (choix nuitees + repas)
- Tableau recapitulatif (combien dorment, combien mangent par creneau)
- Vue calendrier

### Phase 5 - Covoiturage (Sprint 9)

- Declaration conducteur/passager par evenement
- Interface d'attribution admin
- Notifications d'attribution

### Phase 6 - Notifications et PWA (Sprint 10)

- Configuration PWA (manifest, service worker, installation mobile)
- Notifications push (annonces, sondages, rappels, covoiturage)
- Preferences de notification

### Phase 7 - Polish et deploiement

- Tests et corrections
- Deploiement (Vercel pour le frontend, Supabase cloud pour le backend)
- Onboarding des premiers membres
