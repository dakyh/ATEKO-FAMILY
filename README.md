# Ateko Family · Memory Wall

Mur de souvenirs de la fête de fin d'année Ateko au Riu Baobab (17 – 19 décembre 2026).
Site : **https://dakyh.github.io/ATEKO-FAMILY/**

## Comment ça marche

- **Pendant la fête** : les participants ajoutent photos et petits mots sur le site. Ils arrivent dans **Supabase** et s'affichent en direct (mise à jour toutes les 20 s).
- **Toutes les 10 minutes**, une **GitHub Action** (`.github/workflows/sync.yml`) copie les nouveaux souvenirs dans ce dépôt :
  - les photos dans `photos/` (miniatures dans `photos/thumbs/`) ;
  - les messages dans `data/souvenirs.json`.
- **Après la fête** : on passe `ARCHIVE_ONLY: true` dans `config.js`. Le site ne dépend plus de Supabase et vit uniquement sur GitHub.

## Mise en place (une seule fois)

### 1. Supabase
1. Créer un projet sur https://supabase.com (offre gratuite).
2. **SQL Editor** → coller le contenu de `supabase/setup.sql` → **Run**.
3. **Project Settings → API** : noter
   - l'**URL du projet** ;
   - la clé **anon public** (pour le site) ;
   - la clé **service_role** (pour GitHub uniquement — à ne jamais publier).

### 2. Le site
Dans `config.js`, remplir `SUPABASE_URL` et `SUPABASE_ANON_KEY` (clé **anon**), et `ACCENT` avec la couleur Ateko.
Déposer le logo sous le nom `assets/logo.png` (PNG transparent conseillé).

### 3. GitHub
1. **Settings → Secrets and variables → Actions → New repository secret** :
   - `SUPABASE_URL` = l'URL du projet ;
   - `SUPABASE_SERVICE_KEY` = la clé **service_role**.
2. **Settings → Pages** : *Source* = **Deploy from a branch**, branche **main**, dossier **/ (root)**.
3. **Actions** → « Archiver les souvenirs » → **Run workflow** pour tester.

## Modération
Dans Supabase → **Table Editor → souvenirs**, cocher `hidden` sur un souvenir : il disparaît du site, et l'Action le retire aussi du dépôt au passage suivant.

## Après la fête
1. Vérifier que l'Action a tout copié (le nombre de souvenirs dans `data/souvenirs.json`).
2. Mettre `ARCHIVE_ONLY: true` dans `config.js`.
3. Désactiver l'Action (**Actions → Archiver les souvenirs → ⋯ → Disable workflow**).
4. Faire une copie du dépôt (**Code → Download ZIP**) dans Google Drive.
