-- Phase 5a: media purpose + message attachments/reactions + helpers

alter table public.media_objects
  drop constraint if exists media_objects_purpose_check;

alter table public.media_objects
  add constraint media_objects_purpose_check check (
    purpose in (
      'avatar',
      'banner',
      'server_icon',
      'attachment',
      'emoji',
      'sticker',
      'sound',
      'event_cover',
      'widget',
      'other'
    )
  );

create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  media_object_id uuid not null references public.media_objects (id) on delete restrict,
  filename text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width int,
  height int,
  duration_secs numeric,
  waveform text,
  ephemeral boolean not null default false,
  created_at timestamptz not null default now()
);

create index message_attachments_message_id_idx
  on public.message_attachments (message_id);

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji_name text not null,
  emoji_animated boolean not null default false,
  burst boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji_name)
);

create index message_reactions_message_id_idx
  on public.message_reactions (message_id);

create index if not exists messages_pinned_idx
  on public.messages (channel_id)
  where pinned and deleted_at is null;

-- Helpers (SECURITY DEFINER in app; public wrappers for RLS)
create or replace function app.can_view_message(p_message_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.messages m
    where m.id = p_message_id
      and (m.deleted_at is null or app.has_perm(m.channel_id, 13, p_user_id))
      and app.has_perm(m.channel_id, 10, p_user_id)
  );
$$;

create or replace function public.can_view_message(p_message_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select app.can_view_message(p_message_id, p_user_id);
$$;

revoke all on function app.can_view_message(uuid, uuid) from public, anon, authenticated;
revoke all on function public.can_view_message(uuid, uuid) from public, anon;
grant execute on function public.can_view_message(uuid, uuid) to authenticated;
