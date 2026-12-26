-- ==============================================================================
-- WANDERWORLD — Supabase Backend Schema Migration (0001)
-- ==============================================================================
-- Run this entire script inside your Supabase Dashboard → SQL Editor → New query.
-- Safe to re-run (uses IF NOT EXISTS and DROP POLICY IF EXISTS).
--
-- Tables created:
--   1. public.profiles            (1:1 with auth.users)
--   2. public.saved_destinations  (normalized global destination catalog)
--   3. public.wishlist_items      (user ↔ saved_destination join, unique per user)
--
-- Storage bucket created:
--   - avatars (public read, authenticated owner-only upload/update/delete, 5 MB)
-- ==============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
create extension if not exists pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. Helper trigger for updated_at timestamps
-- ------------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 2. Profiles table (1:1 with auth.users)
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_full_name_len check (char_length(full_name) <= 120),
  constraint profiles_bio_len check (char_length(bio) <= 600)
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- Auto-create profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 3. Saved destinations table (shared normalized catalog of places)
-- ------------------------------------------------------------------------------
create table if not exists public.saved_destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  country text not null default '',
  region text not null default '',
  place_type text not null default '',
  display_name text not null default '',
  latitude double precision,
  longitude double precision,
  osm_type text,
  osm_id text,
  image_url text,
  image_credit text,
  image_license text,
  summary text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint saved_destinations_slug_len check (char_length(slug) between 1 and 220),
  constraint saved_destinations_name_len check (char_length(name) between 1 and 200),
  constraint saved_destinations_lat_range check (latitude is null or (latitude >= -90 and latitude <= 90)),
  constraint saved_destinations_lon_range check (longitude is null or (longitude >= -180 and longitude <= 180))
);

create index if not exists idx_saved_destinations_slug on public.saved_destinations (slug);
create index if not exists idx_saved_destinations_country on public.saved_destinations (country);

drop trigger if exists set_saved_destinations_updated_at on public.saved_destinations;
create trigger set_saved_destinations_updated_at
  before update on public.saved_destinations
  for each row
  execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Wishlist items table (user ↔ destination, prevents duplicates per user)
-- ------------------------------------------------------------------------------
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  destination_id uuid not null references public.saved_destinations (id) on delete cascade,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  constraint wishlist_items_notes_len check (char_length(notes) <= 500),
  constraint wishlist_items_user_destination_unique unique (user_id, destination_id)
);

create index if not exists idx_wishlist_items_user_id on public.wishlist_items (user_id);
create index if not exists idx_wishlist_items_destination_id on public.wishlist_items (destination_id);

-- ------------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.saved_destinations enable row level security;
alter table public.wishlist_items enable row level security;

-- Profiles: strictly owner-only read, insert, and update
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Saved destinations: public read; authenticated insert/update for upsert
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

drop policy if exists "Authenticated users can refresh destination metadata" on public.saved_destinations;
create policy "Authenticated users can refresh destination metadata"
  on public.saved_destinations for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

-- Wishlist items: strictly owner-only CRUD
drop policy if exists "Users can view own wishlist" on public.wishlist_items;
create policy "Users can view own wishlist"
  on public.wishlist_items for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add to own wishlist" on public.wishlist_items;
create policy "Users can add to own wishlist"
  on public.wishlist_items for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own wishlist notes" on public.wishlist_items;
create policy "Users can update own wishlist notes"
  on public.wishlist_items for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove from own wishlist" on public.wishlist_items;
create policy "Users can remove from own wishlist"
  on public.wishlist_items for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 6. Supabase Storage bucket & policies for profile photographs (avatars)
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access to avatar photos
drop policy if exists "Public can view avatars" on storage.objects;
create policy "Public can view avatars"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

-- Users can upload only inside their own folder: avatars/<auth.uid()>/<filename>
drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can update only their own avatar files
drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete only their own avatar files
drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
