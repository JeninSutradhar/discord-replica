-- Phase 4a: social + DM + presence tables

do $$ begin
  create type public.friendship_status as enum ('pending', 'accepted');
exception when duplicate_object then null;
end $$;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  status public.friendship_status not null,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_pair_order check (user_a < user_b),
  constraint friendships_requested_by_in_pair check (requested_by in (user_a, user_b)),
  constraint friendships_user_a_user_b_key unique (user_a, user_b)
);

create index if not exists friendships_user_a_idx on public.friendships (user_a);
create index if not exists friendships_user_b_idx on public.friendships (user_b);
create index if not exists friendships_requested_by_status_idx on public.friendships (requested_by, status);

create trigger friendships_set_updated_at
  before update on public.friendships
  for each row execute function public.set_updated_at();

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  reason text,
  primary key (blocker_id, blocked_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_id)
);

create index if not exists user_blocks_blocked_id_idx on public.user_blocks (blocked_id);

create table if not exists public.user_notes (
  author_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (author_id, target_id)
);

create trigger user_notes_set_updated_at
  before update on public.user_notes
  for each row execute function public.set_updated_at();

create table if not exists public.dm_channels (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  name text,
  icon_path text,
  owner_id uuid references public.profiles (id) on delete set null,
  last_message_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.dm_participants (
  dm_channel_id uuid not null references public.dm_channels (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  nick text,
  joined_at timestamptz not null default now(),
  hidden boolean not null default false,
  primary key (dm_channel_id, user_id)
);

create index if not exists dm_participants_user_id_idx on public.dm_participants (user_id);

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  dm_channel_id uuid not null references public.dm_channels (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text,
  type public.message_type not null default 'default',
  reply_to_id uuid references public.dm_messages (id) on delete set null,
  flags int not null default 0,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists dm_messages_channel_created_idx
  on public.dm_messages (dm_channel_id, created_at desc)
  where deleted_at is null;

create table if not exists public.dm_read_states (
  user_id uuid not null references public.profiles (id) on delete cascade,
  dm_channel_id uuid not null references public.dm_channels (id) on delete cascade,
  last_read_message_id uuid,
  last_read_at timestamptz not null default now(),
  primary key (user_id, dm_channel_id)
);

create table if not exists public.dm_channel_pairs (
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  dm_channel_id uuid not null unique references public.dm_channels (id) on delete cascade,
  primary key (user_a, user_b),
  constraint dm_channel_pairs_order check (user_a < user_b)
);

create table if not exists public.presence_snapshots (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status public.user_status not null,
  custom_status text,
  activities jsonb not null default '[]'::jsonb,
  client_status jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz not null default now()
);

create or replace function public.bump_dm_last_message_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.dm_channels
     set last_message_id = new.id
   where id = new.dm_channel_id;
  return new;
end;
$$;

drop trigger if exists dm_messages_bump_last_message on public.dm_messages;
create trigger dm_messages_bump_last_message
  after insert on public.dm_messages
  for each row execute function public.bump_dm_last_message_id();
