-- Phase 6a: search_vector, inbox, moderation/audit, discover categories

-- Search
alter table public.messages
  add column if not exists search_vector tsvector;

create or replace function app.messages_search_vector_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.content, '')), 'A');
  return new;
end;
$$;

drop trigger if exists messages_search_vector_trg on public.messages;
create trigger messages_search_vector_trg
  before insert or update of content on public.messages
  for each row execute function app.messages_search_vector_update();

update public.messages
set search_vector = setweight(to_tsvector('english', coalesce(content, '')), 'A')
where search_vector is null and deleted_at is null;

create index if not exists messages_search_vector_idx
  on public.messages using gin (search_vector);

-- Moderation action enum (text check for simplicity if enum missing)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'moderation_action') then
    create type public.moderation_action as enum (
      'kick', 'ban', 'unban', 'timeout', 'warn', 'softban'
    );
  end if;
end $$;

create table if not exists public.moderation_cases (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  moderator_id uuid references public.profiles (id) on delete set null,
  action public.moderation_action not null,
  reason text,
  duration_seconds int,
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists moderation_cases_server_created_idx
  on public.moderation_cases (server_id, created_at desc);
create index if not exists moderation_cases_target_idx
  on public.moderation_cases (target_user_id);

create table if not exists public.audit_log_entries (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action_type int not null,
  target_type text,
  target_id uuid,
  changes jsonb not null default '[]'::jsonb,
  reason text,
  options jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_entries_server_created_idx
  on public.audit_log_entries (server_id, created_at desc);

create table if not exists public.notification_inbox_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('mention', 'friend', 'server', 'system')),
  title text not null,
  body text,
  reference jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notification_inbox_unread_idx
  on public.notification_inbox_items (user_id, created_at desc)
  where read_at is null;
create index if not exists notification_inbox_user_created_idx
  on public.notification_inbox_items (user_id, created_at desc);

create table if not exists public.discovery_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  position int not null default 0
);

create table if not exists public.server_discovery_categories (
  server_id uuid not null references public.servers (id) on delete cascade,
  category_id uuid not null references public.discovery_categories (id) on delete cascade,
  primary key (server_id, category_id)
);

insert into public.discovery_categories (name, slug, position)
values
  ('Gaming', 'gaming', 0),
  ('Science & Tech', 'science-tech', 1),
  ('Entertainment', 'entertainment', 2),
  ('Community', 'community', 3)
on conflict (name) do nothing;

-- Mention inbox trigger (username @mentions)
create or replace function app.enqueue_mention_inbox()
returns trigger
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_server uuid;
  v_author text;
  r record;
  mention text;
begin
  if new.deleted_at is not null or new.content is null or new.content = '' then
    return new;
  end if;

  select c.server_id into v_server
  from public.channels c where c.id = new.channel_id;

  select coalesce(p.display_name, p.username) into v_author
  from public.profiles p where p.id = new.author_id;

  for r in
    select distinct p.id as uid, p.username
    from public.profiles p
    where new.content ~* ('(^|[^[:alnum:]_])@' || p.username || '([^[:alnum:]_]|$)')
      and p.id is distinct from new.author_id
      and exists (
        select 1 from public.server_members sm
        where sm.server_id = v_server and sm.user_id = p.id
      )
  loop
    insert into public.notification_inbox_items (user_id, category, title, body, reference)
    values (
      r.uid,
      'mention',
      coalesce(v_author, 'Someone') || ' mentioned you',
      left(new.content, 200),
      jsonb_build_object(
        'message_id', new.id,
        'channel_id', new.channel_id,
        'server_id', v_server,
        'author_id', new.author_id
      )
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists messages_mention_inbox_trg on public.messages;
create trigger messages_mention_inbox_trg
  after insert on public.messages
  for each row execute function app.enqueue_mention_inbox();

-- Helpers for effective channel permissions bitmask
create or replace function public.channel_permissions(p_channel_id uuid, p_user_id uuid default auth.uid())
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select app.channel_permissions(p_channel_id, p_user_id);
$$;

revoke all on function public.channel_permissions(uuid, uuid) from public, anon;
grant execute on function public.channel_permissions(uuid, uuid) to authenticated;

create or replace function public.append_audit_log(
  p_server_id uuid,
  p_action_type int,
  p_target_type text default null,
  p_target_id uuid default null,
  p_reason text default null,
  p_changes jsonb default '[]'::jsonb,
  p_options jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_id uuid;
begin
  insert into public.audit_log_entries (
    server_id, actor_id, action_type, target_type, target_id, changes, reason, options
  ) values (
    p_server_id, auth.uid(), p_action_type, p_target_type, p_target_id,
    coalesce(p_changes, '[]'::jsonb), p_reason, coalesce(p_options, '{}'::jsonb)
  ) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.append_audit_log(uuid, int, text, uuid, text, jsonb, jsonb) from public, anon;
grant execute on function public.append_audit_log(uuid, int, text, uuid, text, jsonb, jsonb) to authenticated;
