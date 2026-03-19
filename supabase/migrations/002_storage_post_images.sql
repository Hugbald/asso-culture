-- ============================================================
-- Association Culturelle — Storage Bucket post-images
-- ============================================================
--
-- NOTE: Création du bucket via SQL
-- Supabase permet de créer des buckets en insérant dans storage.buckets.
-- Si vous préférez utiliser le tableau de bord :
-- 1. Allez dans Storage > New bucket
-- 2. Nom : post-images
-- 3. Cochez "Public bucket" pour un accès lecture public
-- 4. Appliquez ensuite uniquement les politiques RLS ci-dessous
--    (Storage > post-images > Policies > New policy)
--
-- ============================================================
-- Création du bucket post-images (public)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images',
  'post-images',
  true,
  5242880,  -- 5 Mo
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do nothing;

-- ============================================================
-- Politiques RLS sur storage.objects
-- ============================================================

-- Upload : les utilisateurs authentifiés peuvent uploader dans leur propre dossier
-- Le chemin doit être {userId}/... (ex: abc123/1700000000000-photo.jpg)
create policy "Utilisateurs authentifiés peuvent uploader dans leur dossier"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (auth.jwt()->>'sub')
  );

-- Lecture : tout le monde peut lire (bucket public)
create policy "Lecture publique des images de posts"
  on storage.objects
  for select
  to public
  using (bucket_id = 'post-images');

-- Suppression : les utilisateurs peuvent supprimer leurs propres fichiers
create policy "Utilisateurs peuvent supprimer leurs propres fichiers"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and owner_id = (auth.jwt()->>'sub')
  );

-- ============================================================
-- Posts : autoriser les auteurs à supprimer leurs propres posts
-- (complément à la politique existante "Admins can delete any post")
-- ============================================================
create policy "Les auteurs peuvent supprimer leurs propres posts"
  on public.posts
  for delete
  using (auth.uid() = author_id);
