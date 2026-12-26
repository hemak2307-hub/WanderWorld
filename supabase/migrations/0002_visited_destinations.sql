-- ==============================================================================
-- WANDERWORLD — Supabase Backend Schema Migration (0002)
-- ==============================================================================
-- Visited destinations tracking, wishlist updated_at timestamp, and RLS hardening.
-- Run this script in Supabase Dashboard → SQL Editor → New query
-- AFTER running 0001_wanderworld_schema.sql.
-- Safe to re-run (uses IF NOT EXISTS, DROP POLICY IF EXISTS, DROP TRIGGER IF EXISTS).
--
-- Changes:
--   1. public.visited_destinations (user ↔ saved_destination, date/rating/notes)
--   2. public.wishlist_items.updated_at + trigger
--   3. Tightened RLS on public.saved_destinations (remove broad cross-user UPDATE)
--   4. Optional safety constraints on public.profiles.avatar_url
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Wishlist updated_at column & trigger
-- ------------------------------------------------------------------------------
alter table public.wishlist_items
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

drop trigger if exists set_wishlist_items_updated_at on public.wishlist_items;
create trigger set_wishlist_items_updated_at
  before update on public.wishlist_items
  for each row
  execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Visited destinations table (user ↔ destination, unique per user)
-- ------------------------------------------------------------------------------
create table if not exists public.visited_destinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  destination_id uuid not null references public.saved_destinations (id) on delete cascade,
  visited_on date,
  rating smallint,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint visited_destinations_rating_range check (rating is null or (rating >= 1 and rating <= 5)),
  constraint visited_destinations_notes_len check (char_length(notes) <= 1000),
  constraint visited_destinations_date_reasonable check (visited_on is null or (visited_on >= date '1900-01-01' and visited_on <= (current_date + 1))),
  constraint visited_destinations_user_destination_unique unique (user_id, destination_id)
);

create index if not exists idx_visited_destinations_user_id on public.visited_destinations (user_id);
create index if not exists idx_visited_destinations_destination_id on public.visited_destinations (destination_id);
create index if not exists idx_visited_destinations_visited_on on public.visited_destinations (user_id, visited_on desc nulls last);

drop trigger if exists set_visited_destinations_updated_at on public.visited_destinations;
create trigger set_visited_destinations_updated_at
  before update on public.visited_destinations
  for each row
  execute function public.handle_updated_at();

alter table public.visited_destinations enable row level security;

-- Visited destinations: strictly owner-only CRUD
drop policy if exists "Users can view own visited destinations" on public.visited_destinations;
create policy "Users can view own visited destinations"
  on public.visited_destinations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add own visited destinations" on public.visited_destinations;
create policy "Users can add own visited destinations"
  on public.visited_destinations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own visited destinations" on public.visited_destinations;
create policy "Users can update own visited destinations"
  on public.visited_destinations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove own visited destinations" on public.visited_destinations;
create policy "Users can remove own visited destinations"
  on public.visited_destinations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 3. Tighten RLS on public.saved_destinations
--    Prevent authenticated users from overwriting shared destination records.
--    Clients insert missing rows using INSERT ... ON CONFLICT DO NOTHING semantics.
-- ------------------------------------------------------------------------------
drop policy if exists "Authenticated users can refresh destination metadata" on public.saved_destinations;

-- Ensure SELECT / INSERT policies remain properly scoped
drop policy if exists "Anyone can view saved destinations" on public.saved_destinations;
create policy "Anyone can view saved destinations"
  on public.saved_destinations for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can add destinations" on public.saved_destinations;
create policy "Authenticated users can add destinations"
  on public.saved_destinations for insert
  to authenticated
  with check (auth.uid() is not null);

-- ------------------------------------------------------------------------------
-- 4. Guardrails on public.profiles.avatar_url (HTTPS/HTTP URL only, max 2048 chars)
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_avatar_url_valid'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_url_valid
      check (
        avatar_url is null
        or (char_length(avatar_url) <= 2048 and avatar_url ~ '^https?://')
      );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 5. Tighten avatars Storage policy to prevent nested traversal & enforce folder owner
-- ------------------------------------------------------------------------------
drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
  );
