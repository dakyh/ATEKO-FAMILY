-- Memory Wall "Ateko Family" — à coller dans Supabase > SQL Editor, puis "Run".

-- 1. Table des souvenirs
create table if not exists public.souvenirs (
  id          text primary key check (id ~ '^[a-z0-9]{6,32}$'),
  msg         text not null check (char_length(msg) between 1 and 280),
  who         text not null check (char_length(who) between 1 and 40),
  day         int  not null check (day between 1 and 3),
  has_photo   boolean not null default false,
  hidden      boolean not null default false,  -- modération : passer à true pour masquer
  created_at  timestamptz not null default now()
);

alter table public.souvenirs enable row level security;

-- Tout le monde peut lire les souvenirs non masqués
drop policy if exists "lecture publique" on public.souvenirs;
create policy "lecture publique" on public.souvenirs
  for select to anon, authenticated using (hidden = false);

-- Tout le monde peut ajouter un souvenir (jamais modifier ni supprimer)
drop policy if exists "ajout public" on public.souvenirs;
create policy "ajout public" on public.souvenirs
  for insert to anon, authenticated with check (hidden = false);

-- 2. Dossier des photos (public en lecture, JPEG uniquement, 5 Mo max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "envoi photos" on storage.objects;
create policy "envoi photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'photos');
