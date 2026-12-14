-- Memory Wall "Ateko Family" — à coller dans Supabase > SQL Editor, puis "Run".
-- Peut être relancé sans risque.

-- 1. Table des souvenirs
create table if not exists public.souvenirs (
  id          text primary key check (id ~ '^[a-z0-9]{6,32}$'),
  msg         text not null check (char_length(msg) between 1 and 280),
  who         text not null check (char_length(who) between 1 and 40),
  day         int  not null check (day between 1 and 3),
  has_photo   boolean not null default false,  -- photo, ou miniature de la vidéo
  hidden      boolean not null default false,  -- modération : passer à true pour masquer
  created_at  timestamptz not null default now()
);
alter table public.souvenirs add column if not exists video boolean not null default false;
alter table public.souvenirs add column if not exists ext text;
alter table public.souvenirs drop constraint if exists souvenirs_ext_check;
alter table public.souvenirs add constraint souvenirs_ext_check
  check (ext is null or ext in ('mp4','mov','webm'));

alter table public.souvenirs enable row level security;

drop policy if exists "lecture publique" on public.souvenirs;
create policy "lecture publique" on public.souvenirs
  for select to anon, authenticated using (hidden = false);

drop policy if exists "ajout public" on public.souvenirs;
create policy "ajout public" on public.souvenirs
  for insert to anon, authenticated with check (hidden = false);

grant select, insert on public.souvenirs to anon, authenticated;
grant select on public.souvenirs to service_role;

-- 2. Dossier des photos et vidéos (public, 30 Mo max par fichier)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 31457280,
        array['image/jpeg','video/mp4','video/quicktime','video/webm'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "envoi photos" on storage.objects;
create policy "envoi photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'photos');
