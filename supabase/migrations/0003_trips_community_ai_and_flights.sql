-- ==============================================================================
-- WANDERWORLD — Supabase Backend Schema Migration (0003)
-- ==============================================================================
-- Adds:
--   1. public.public_profiles view (safe author display fields, no emails)
--   2. My Trips management: public.trips & public.trip_items
--   3. Travel Community: public.community_posts, public.post_likes,
--      public.post_comments, public.post_reports + community-photos bucket
--   4. AI Assistant history: public.ai_conversations & public.ai_messages
--   5. Edge Function support: public.flight_search_cache & public.api_rate_limits
--      (RLS enabled with NO public/client policies — service-role only)
--
-- Run AFTER 0001_wanderworld_schema.sql and 0002_visited_destinations.sql.
-- Safe to re-run (uses IF NOT EXISTS, DROP POLICY IF EXISTS, DROP TRIGGER IF EXISTS).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Safe public author profile view (keeps public.profiles strictly owner-only)
-- ------------------------------------------------------------------------------
create or replace view public.public_profiles as
  select
    id,
    nullif(trim(full_name), '') as display_name,
    avatar_url,
    created_at
  from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- ------------------------------------------------------------------------------
-- 2. Personal Trips & Itinerary Items (My Trips)
-- ------------------------------------------------------------------------------
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  destination_name text not null default '',
  destination_country text not null default '',
  start_date date,
  end_date date,
  travellers smallint not null default 1,
  budget_amount numeric(12, 2),
  budget_currency text not null default 'USD',
  status text not null default 'planning',
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint trips_title_len check (char_length(trim(title)) between 1 and 120),
  constraint trips_dest_name_len check (char_length(destination_name) <= 200),
  constraint trips_dest_country_len check (char_length(destination_country) <= 160),
  constraint trips_dates_order check (end_date is null or start_date is null or end_date >= start_date),
  constraint trips_travellers_range check (travellers between 1 and 30),
  constraint trips_budget_nonneg check (budget_amount is null or budget_amount >= 0),
  constraint trips_currency_len check (char_length(budget_currency) = 3),
  constraint trips_status_valid check (status in ('planning', 'booked', 'completed', 'cancelled')),
  constraint trips_notes_len check (char_length(notes) <= 2000)
);

create index if not exists idx_trips_user_id on public.trips (user_id, start_date desc nulls last);

drop trigger if exists set_trips_updated_at on public.trips;
create trigger set_trips_updated_at
  before update on public.trips
  for each row
  execute function public.handle_updated_at();

alter table public.trips enable row level security;

drop policy if exists "Users can view own trips" on public.trips;
create policy "Users can view own trips"
  on public.trips for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own trips" on public.trips;
create policy "Users can create own trips"
  on public.trips for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own trips" on public.trips;
create policy "Users can update own trips"
  on public.trips for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own trips" on public.trips;
create policy "Users can delete own trips"
  on public.trips for delete
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.trip_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day_number smallint,
  item_type text not null default 'activity',
  title text not null,
  location text not null default '',
  scheduled_time text not null default '',
  cost_amount numeric(12, 2),
  cost_currency text not null default 'USD',
  booking_url text,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint trip_items_day_range check (day_number is null or (day_number >= 1 and day_number <= 365)),
  constraint trip_items_type_valid check (item_type in ('flight', 'stay', 'activity', 'dining', 'transport', 'note')),
  constraint trip_items_title_len check (char_length(trim(title)) between 1 and 200),
  constraint trip_items_location_len check (char_length(location) <= 200),
  constraint trip_items_time_len check (char_length(scheduled_time) <= 60),
  constraint trip_items_cost_nonneg check (cost_amount is null or cost_amount >= 0),
  constraint trip_items_currency_len check (char_length(cost_currency) = 3),
  constraint trip_items_url_valid check (booking_url is null or (char_length(booking_url) <= 2048 and booking_url ~ '^https?://')),
  constraint trip_items_notes_len check (char_length(notes) <= 1000)
);

create index if not exists idx_trip_items_trip_id on public.trip_items (trip_id, day_number asc nulls last, created_at asc);
create index if not exists idx_trip_items_user_id on public.trip_items (user_id);

drop trigger if exists set_trip_items_updated_at on public.trip_items;
create trigger set_trip_items_updated_at
  before update on public.trip_items
  for each row
  execute function public.handle_updated_at();

alter table public.trip_items enable row level security;

drop policy if exists "Users can view own trip items" on public.trip_items;
create policy "Users can view own trip items"
  on public.trip_items for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own trip items" on public.trip_items;
create policy "Users can create own trip items"
  on public.trip_items for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own trip items" on public.trip_items;
create policy "Users can update own trip items"
  on public.trip_items for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own trip items" on public.trip_items;
create policy "Users can delete own trip items"
  on public.trip_items for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 3. Travel Community (Posts, Likes, Comments, Reports)
-- ------------------------------------------------------------------------------
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  destination_name text not null default '',
  destination_country text not null default '',
  body text not null,
  photos jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}'::text[],
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint community_posts_title_len check (char_length(trim(title)) between 2 and 160),
  constraint community_posts_dest_len check (char_length(destination_name) <= 160),
  constraint community_posts_country_len check (char_length(destination_country) <= 120),
  constraint community_posts_body_len check (char_length(trim(body)) between 10 and 5000),
  constraint community_posts_photos_array check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 6),
  constraint community_posts_tags_max check (cardinality(tags) <= 8)
);

create index if not exists idx_community_posts_created_at on public.community_posts (created_at desc);
create index if not exists idx_community_posts_user_id on public.community_posts (user_id);

drop trigger if exists set_community_posts_updated_at on public.community_posts;
create trigger set_community_posts_updated_at
  before update on public.community_posts
  for each row
  execute function public.handle_updated_at();

alter table public.community_posts enable row level security;

drop policy if exists "Anyone can read community posts" on public.community_posts;
create policy "Anyone can read community posts"
  on public.community_posts for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create own posts" on public.community_posts;
create policy "Authenticated users can create own posts"
  on public.community_posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own posts" on public.community_posts;
create policy "Users can update own posts"
  on public.community_posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own posts" on public.community_posts;
create policy "Users can delete own posts"
  on public.community_posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- Likes
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint post_likes_unique unique (post_id, user_id)
);

create index if not exists idx_post_likes_post_id on public.post_likes (post_id);
create index if not exists idx_post_likes_user_id on public.post_likes (user_id);

alter table public.post_likes enable row level security;

drop policy if exists "Anyone can view post likes" on public.post_likes;
create policy "Anyone can view post likes"
  on public.post_likes for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can like posts as themselves" on public.post_likes;
create policy "Users can like posts as themselves"
  on public.post_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove own likes" on public.post_likes;
create policy "Users can remove own likes"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- Comments
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint post_comments_body_len check (char_length(trim(body)) between 1 and 1200)
);

create index if not exists idx_post_comments_post_id on public.post_comments (post_id, created_at asc);
create index if not exists idx_post_comments_user_id on public.post_comments (user_id);

drop trigger if exists set_post_comments_updated_at on public.post_comments;
create trigger set_post_comments_updated_at
  before update on public.post_comments
  for each row
  execute function public.handle_updated_at();

alter table public.post_comments enable row level security;

drop policy if exists "Anyone can read post comments" on public.post_comments;
create policy "Anyone can read post comments"
  on public.post_comments for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can add own comments" on public.post_comments;
create policy "Users can add own comments"
  on public.post_comments for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own comments" on public.post_comments;
create policy "Users can update own comments"
  on public.post_comments for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own comments" on public.post_comments;
create policy "Users can delete own comments"
  on public.post_comments for delete
  to authenticated
  using (auth.uid() = user_id);

-- Content Reports
create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  details text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default timezone('utc', now()),
  constraint post_reports_reason_valid check (reason in ('spam', 'harassment', 'misinformation', 'inappropriate', 'copyright', 'other')),
  constraint post_reports_details_len check (char_length(details) <= 800),
  constraint post_reports_status_valid check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  constraint post_reports_unique unique (post_id, reporter_id)
);

create index if not exists idx_post_reports_post_id on public.post_reports (post_id);

alter table public.post_reports enable row level security;

drop policy if exists "Users can submit own reports" on public.post_reports;
create policy "Users can submit own reports"
  on public.post_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id and status = 'open');

drop policy if exists "Users can view own submitted reports" on public.post_reports;
create policy "Users can view own submitted reports"
  on public.post_reports for select
  to authenticated
  using (auth.uid() = reporter_id);

-- Storage bucket for Community post photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-photos',
  'community-photos',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view community photos" on storage.objects;
create policy "Public can view community photos"
  on storage.objects for select
  to public
  using (bucket_id = 'community-photos');

drop policy if exists "Users can upload own community photos" on storage.objects;
create policy "Users can upload own community photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'community-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Users can update own community photos" on storage.objects;
create policy "Users can update own community photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'community-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
  )
  with check (
    bucket_id = 'community-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Users can delete own community photos" on storage.objects;
create policy "Users can delete own community photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'community-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 1
  );

-- ------------------------------------------------------------------------------
-- 4. AI Travel Assistant Conversation History (Owner-only)
-- ------------------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ai_conversations_title_len check (char_length(trim(title)) between 1 and 160)
);

create index if not exists idx_ai_conversations_user_id on public.ai_conversations (user_id, updated_at desc);

drop trigger if exists set_ai_conversations_updated_at on public.ai_conversations;
create trigger set_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row
  execute function public.handle_updated_at();

alter table public.ai_conversations enable row level security;

drop policy if exists "Users can manage own AI conversations" on public.ai_conversations;
create policy "Users can manage own AI conversations"
  on public.ai_conversations for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null,
  content text not null,
  model text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_messages_role_valid check (role in ('user', 'assistant')),
  constraint ai_messages_content_len check (char_length(trim(content)) between 1 and 12000),
  constraint ai_messages_model_len check (model is null or char_length(model) <= 120)
);

create index if not exists idx_ai_messages_conv_id on public.ai_messages (conversation_id, created_at asc);
create index if not exists idx_ai_messages_user_id on public.ai_messages (user_id);

alter table public.ai_messages enable row level security;

drop policy if exists "Users can view own AI messages" on public.ai_messages;
create policy "Users can view own AI messages"
  on public.ai_messages for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own AI messages" on public.ai_messages;
create policy "Users can insert own AI messages"
  on public.ai_messages for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own AI messages" on public.ai_messages;
create policy "Users can delete own AI messages"
  on public.ai_messages for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 5. Server-side Cache & Rate Limiting (Edge Functions / Service Role ONLY)
--    RLS is enabled with ZERO client policies so anon/authenticated cannot read/write.
-- ------------------------------------------------------------------------------
create table if not exists public.flight_search_cache (
  cache_key text primary key,
  payload jsonb not null,
  retrieved_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null
);

create index if not exists idx_flight_search_cache_expires on public.flight_search_cache (expires_at);

alter table public.flight_search_cache enable row level security;

create table if not exists public.api_rate_limits (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  subject text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_api_rate_limits_lookup
  on public.api_rate_limits (bucket, subject, created_at desc);

alter table public.api_rate_limits enable row level security;
