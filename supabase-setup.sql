-- Enjoy The App: shared band data and files attached to songs
-- Paste this into Supabase Dashboard > SQL Editor and run it.
-- This pilot gives anyone with the app URL public read/write access.

create table if not exists public.enjoy_band_data (
  id text primary key check (id = 'main'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.enjoy_band_data enable row level security;
grant select, insert, update, delete on public.enjoy_band_data to anon;

drop policy if exists "Band can read shared app data" on public.enjoy_band_data;
create policy "Band can read shared app data"
  on public.enjoy_band_data for select to anon using (true);

drop policy if exists "Band can create shared app data" on public.enjoy_band_data;
create policy "Band can create shared app data"
  on public.enjoy_band_data for insert to anon with check (id = 'main');

drop policy if exists "Band can update shared app data" on public.enjoy_band_data;
create policy "Band can update shared app data"
  on public.enjoy_band_data for update to anon using (id = 'main') with check (id = 'main');

drop policy if exists "Band can delete shared app data" on public.enjoy_band_data;
create policy "Band can delete shared app data"
  on public.enjoy_band_data for delete to anon using (id = 'main');

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'enjoy_band_data'
  ) then
    alter publication supabase_realtime add table public.enjoy_band_data;
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enjoy-song-files', 'enjoy-song-files', true, 52428800, null)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = null;

drop policy if exists "Band can read song PDFs" on storage.objects;
drop policy if exists "Band can upload song PDFs" on storage.objects;
drop policy if exists "Band can delete song PDFs" on storage.objects;
drop policy if exists "Band can read song files" on storage.objects;
create policy "Band can read song files"
  on storage.objects for select to anon using (bucket_id = 'enjoy-song-files');

drop policy if exists "Band can upload song files" on storage.objects;
create policy "Band can upload song files"
  on storage.objects for insert to anon with check (bucket_id = 'enjoy-song-files');

drop policy if exists "Band can delete song files" on storage.objects;
create policy "Band can delete song files"
  on storage.objects for delete to anon using (bucket_id = 'enjoy-song-files');

