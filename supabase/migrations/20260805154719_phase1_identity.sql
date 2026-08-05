-- Phase 1 identity: profiles, user_settings, media_objects, auth trigger, RLS

create extension if not exists "pgcrypto" with schema extensions;
create extension if not exists "citext" with schema extensions;
create extension if not exists "pg_trgm" with schema extensions;

do $$ begin
  create type public.user_status as enum ('online', 'idle', 'dnd', 'invisible');
exception
  when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null,
  display_name text not null,
  discriminator char(4),
  avatar_path text,
  banner_path text,
  bio text,
  pronouns text,
  accent_color text,
  flags bigint not null default 0,
  premium_type smallint not null default 0,
  premium_since timestamptz,
  status public.user_status not null default 'invisible',
  custom_status text,
  custom_status_emoji text,
  custom_status_expires_at timestamptz,
  locale text not null default 'en-US',
  email_notifications boolean not null default true,
  mfa_enabled_cache boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint profiles_username_len check (char_length(username::text) between 2 and 32),
  constraint profiles_username_format check (username::text ~ '^[a-z0-9_]+$'),
  constraint profiles_display_name_len check (char_length(display_name) between 1 and 32),
  constraint profiles_bio_len check (bio is null or char_length(bio) <= 190),
  constraint profiles_pronouns_len check (pronouns is null or char_length(pronouns) <= 40),
  constraint profiles_accent_color_hex check (
    accent_color is null or accent_color ~ '^#[0-9A-Fa-f]{6}$'
  ),
  constraint profiles_custom_status_len check (
    custom_status is null or char_length(custom_status) <= 128
  )
);

create unique index profiles_username_key on public.profiles (username);
create index profiles_username_trgm_idx on public.profiles using gin ((username::text) gin_trgm_ops);
create index profiles_created_at_idx on public.profiles (created_at desc);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'dark',
  theme_colors jsonb not null default '{}'::jsonb,
  message_display text not null default 'cozy',
  ui_density text not null default 'default',
  locale text not null default 'en-US',
  timezone text,
  accessibility jsonb not null default '{}'::jsonb,
  appearance jsonb not null default '{}'::jsonb,
  text_and_images jsonb not null default '{}'::jsonb,
  notifications jsonb not null default '{}'::jsonb,
  keybinds jsonb not null default '{}'::jsonb,
  privacy jsonb not null default '{}'::jsonb,
  voice_and_video jsonb not null default '{}'::jsonb,
  streamer_mode jsonb not null default '{}'::jsonb,
  advanced jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_settings_theme_check check (theme in ('dark', 'light', 'sync')),
  constraint user_settings_message_display_check check (message_display in ('cozy', 'compact'))
);

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

create table public.media_objects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  bucket text not null,
  path text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  purpose text not null,
  sha256 text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  constraint media_objects_bucket_path_key unique (bucket, path),
  constraint media_objects_status_check check (status in ('pending', 'ready', 'rejected')),
  constraint media_objects_purpose_check check (
    purpose in ('avatar', 'banner', 'attachment', 'emoji', 'sticker', 'other')
  )
);

create index media_objects_owner_created_idx
  on public.media_objects (owner_id, created_at desc);
create index media_objects_pending_idx
  on public.media_objects (status)
  where status = 'pending';

-- Signup trigger: seed profile + settings from auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  uname text;
  dname text;
begin
  uname := lower(nullif(trim(meta ->> 'username'), ''));
  if uname is null or uname !~ '^[a-z0-9_]{2,32}$' then
    uname := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;

  -- Resolve username collisions
  while exists (select 1 from public.profiles p where p.username = uname::extensions.citext) loop
    uname := 'user_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  end loop;

  dname := nullif(trim(meta ->> 'display_name'), '');
  if dname is null then
    dname := split_part(coalesce(new.email, uname), '@', 1);
  end if;
  dname := left(dname, 32);

  insert into public.profiles (id, username, display_name)
  values (new.id, uname::extensions.citext, dname);

  insert into public.user_settings (user_id)
  values (new.id);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.user_settings enable row level security;
alter table public.user_settings force row level security;
alter table public.media_objects enable row level security;
alter table public.media_objects force row level security;

create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (deleted_at is null);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "user_settings_select_own"
  on public.user_settings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_settings_insert_own"
  on public.user_settings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_settings_update_own"
  on public.user_settings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "media_objects_select_own"
  on public.media_objects
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "media_objects_insert_own"
  on public.media_objects
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "media_objects_update_own"
  on public.media_objects
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "media_objects_delete_own"
  on public.media_objects
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

grant usage on schema public to anon, authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.user_settings to authenticated;
grant select, insert, update, delete on table public.media_objects to authenticated;

-- Backfill existing auth users (Phase 0 test accounts)
insert into public.profiles (id, username, display_name)
select
  u.id,
  (
    case
      when coalesce(nullif(lower(trim(u.raw_user_meta_data ->> 'username')), ''), '') ~ '^[a-z0-9_]{2,32}$'
        then lower(trim(u.raw_user_meta_data ->> 'username'))
      else 'user_' || substr(replace(u.id::text, '-', ''), 1, 12)
    end
  )::extensions.citext,
  left(
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(u.email, 'user'), '@', 1)
    ),
    32
  )
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select p.id
from public.profiles p
where not exists (select 1 from public.user_settings s where s.user_id = p.id)
on conflict (user_id) do nothing;
