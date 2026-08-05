-- Phases 9–15 schema: threads, expressions, webhooks, voice, automod, bots, nitro, widgets

-- ===== P9 Threads / forums =====
do $$ begin
  alter type public.channel_type add value if not exists 'public_thread';
  alter type public.channel_type add value if not exists 'private_thread';
  alter type public.channel_type add value if not exists 'news_thread';
exception when duplicate_object then null;
end $$;

create table if not exists public.thread_metadata (
  channel_id uuid primary key references public.channels(id) on delete cascade,
  archived boolean not null default false,
  locked boolean not null default false,
  invitable boolean not null default true,
  auto_archive_duration int not null default 1440,
  archive_timestamp timestamptz,
  create_timestamp timestamptz not null default now()
);

create table if not exists public.thread_members (
  thread_id uuid not null references public.channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  join_timestamp timestamptz not null default now(),
  flags int not null default 0,
  muted boolean not null default false,
  primary key (thread_id, user_id)
);

create table if not exists public.forum_tags (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  name text not null,
  moderated boolean not null default false,
  emoji text,
  unique (channel_id, name)
);

alter table public.thread_metadata enable row level security;
alter table public.thread_metadata force row level security;
alter table public.thread_members enable row level security;
alter table public.thread_members force row level security;
alter table public.forum_tags enable row level security;
alter table public.forum_tags force row level security;

drop policy if exists thread_meta_select on public.thread_metadata;
create policy thread_meta_select on public.thread_metadata for select to authenticated
  using (public.has_perm(channel_id, 10));

drop policy if exists thread_members_select on public.thread_members;
create policy thread_members_select on public.thread_members for select to authenticated
  using (public.has_perm(thread_id, 10));

drop policy if exists thread_members_insert on public.thread_members;
create policy thread_members_insert on public.thread_members for insert to authenticated
  with check (user_id = auth.uid() and public.has_perm(thread_id, 10));

drop policy if exists thread_members_delete on public.thread_members;
create policy thread_members_delete on public.thread_members for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists forum_tags_select on public.forum_tags;
create policy forum_tags_select on public.forum_tags for select to authenticated
  using (public.has_perm(channel_id, 10));

drop policy if exists forum_tags_manage on public.forum_tags;
create policy forum_tags_manage on public.forum_tags for all to authenticated
  using (public.has_perm(channel_id, 4))
  with check (public.has_perm(channel_id, 4));

grant select, insert, delete on public.thread_members to authenticated;
grant select on public.thread_metadata to authenticated;
grant select, insert, update, delete on public.forum_tags to authenticated;

-- ===== P10 Expressions + webhooks =====
create table if not exists public.custom_emojis (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  name text not null,
  media_path text not null,
  animated boolean not null default false,
  available boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (server_id, name)
);

create table if not exists public.stickers (
  id uuid primary key default gen_random_uuid(),
  server_id uuid references public.servers(id) on delete cascade,
  name text not null,
  description text,
  tags text,
  media_path text not null,
  format_type smallint not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.message_stickers (
  message_id uuid not null references public.messages(id) on delete cascade,
  sticker_id uuid not null references public.stickers(id) on delete cascade,
  primary key (message_id, sticker_id)
);

create table if not exists public.soundboard_sounds (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  name text not null,
  media_path text not null,
  volume real not null default 1,
  emoji text,
  created_at timestamptz not null default now()
);

do $$ begin
  create type public.webhook_type as enum ('incoming', 'channel_follower', 'application');
exception when duplicate_object then null;
end $$;

create table if not exists public.webhooks (
  id uuid primary key default gen_random_uuid(),
  type public.webhook_type not null default 'incoming',
  server_id uuid references public.servers(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  name text not null,
  avatar_path text,
  token_hash text not null,
  token_hint text,
  created_at timestamptz not null default now()
);

alter table public.messages add column if not exists webhook_id uuid references public.webhooks(id) on delete set null;

insert into storage.buckets (id, name, public)
values
  ('emojis', 'emojis', true),
  ('stickers', 'stickers', true),
  ('sounds', 'sounds', true)
on conflict (id) do nothing;

alter table public.custom_emojis enable row level security;
alter table public.custom_emojis force row level security;
alter table public.stickers enable row level security;
alter table public.stickers force row level security;
alter table public.message_stickers enable row level security;
alter table public.message_stickers force row level security;
alter table public.soundboard_sounds enable row level security;
alter table public.soundboard_sounds force row level security;
alter table public.webhooks enable row level security;
alter table public.webhooks force row level security;

drop policy if exists custom_emojis_select on public.custom_emojis;
create policy custom_emojis_select on public.custom_emojis for select to authenticated
  using (public.is_server_member(server_id));
drop policy if exists custom_emojis_manage on public.custom_emojis;
create policy custom_emojis_manage on public.custom_emojis for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));

drop policy if exists stickers_select on public.stickers;
create policy stickers_select on public.stickers for select to authenticated
  using (server_id is null or public.is_server_member(server_id));
drop policy if exists stickers_manage on public.stickers;
create policy stickers_manage on public.stickers for all to authenticated
  using (server_id is not null and public.has_server_perm(server_id, 5))
  with check (server_id is not null and public.has_server_perm(server_id, 5));

drop policy if exists message_stickers_select on public.message_stickers;
create policy message_stickers_select on public.message_stickers for select to authenticated
  using (public.can_view_message(message_id));

drop policy if exists soundboard_select on public.soundboard_sounds;
create policy soundboard_select on public.soundboard_sounds for select to authenticated
  using (public.is_server_member(server_id));
drop policy if exists soundboard_manage on public.soundboard_sounds;
create policy soundboard_manage on public.soundboard_sounds for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));

drop policy if exists webhooks_select on public.webhooks;
create policy webhooks_select on public.webhooks for select to authenticated
  using (public.has_perm(channel_id, 5) or public.has_server_perm(server_id, 5));
drop policy if exists webhooks_manage on public.webhooks;
create policy webhooks_manage on public.webhooks for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));

grant select, insert, update, delete on public.custom_emojis, public.stickers, public.soundboard_sounds, public.webhooks to authenticated;
grant select, insert on public.message_stickers to authenticated;

-- ===== P11 Voice =====
create table if not exists public.voice_states (
  server_id uuid not null references public.servers(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id text not null,
  deaf boolean not null default false,
  mute boolean not null default false,
  self_deaf boolean not null default false,
  self_mute boolean not null default false,
  self_stream boolean not null default false,
  self_video boolean not null default false,
  suppress boolean not null default false,
  request_to_speak_timestamp timestamptz,
  updated_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

create table if not exists public.stage_instances (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  channel_id uuid not null unique references public.channels(id) on delete cascade,
  topic text not null,
  privacy_level smallint not null default 2,
  created_at timestamptz not null default now()
);

alter table public.voice_states enable row level security;
alter table public.voice_states force row level security;
alter table public.stage_instances enable row level security;
alter table public.stage_instances force row level security;

drop policy if exists voice_states_select on public.voice_states;
create policy voice_states_select on public.voice_states for select to authenticated
  using (public.is_server_member(server_id));
drop policy if exists voice_states_upsert on public.voice_states;
create policy voice_states_upsert on public.voice_states for all to authenticated
  using (user_id = auth.uid() and public.is_server_member(server_id))
  with check (user_id = auth.uid() and public.is_server_member(server_id));

drop policy if exists stage_select on public.stage_instances;
create policy stage_select on public.stage_instances for select to authenticated
  using (public.is_server_member(server_id));

grant select, insert, update, delete on public.voice_states to authenticated;
grant select on public.stage_instances to authenticated;

alter table public.voice_states replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.voice_states;
exception when duplicate_object then null;
end $$;

-- ===== P12 AutoMod + reports =====
do $$ begin
  create type public.automod_event_type as enum ('message_send');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type public.report_status as enum ('open', 'resolved', 'rejected');
exception when duplicate_object then null;
end $$;

create table if not exists public.automod_rules (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  name text not null,
  event_type public.automod_event_type not null default 'message_send',
  trigger_type smallint not null default 1,
  trigger_metadata jsonb not null default '{}'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  enabled boolean not null default true,
  exempt_roles uuid[] not null default '{}',
  exempt_channels uuid[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.automod_actions_log (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid references public.automod_rules(id) on delete set null,
  server_id uuid not null references public.servers(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  channel_id uuid references public.channels(id) on delete set null,
  message_id uuid,
  action jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  server_id uuid references public.servers(id) on delete set null,
  channel_id uuid references public.channels(id) on delete set null,
  message_id uuid,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  status public.report_status not null default 'open',
  resolver_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.automod_rules enable row level security;
alter table public.automod_rules force row level security;
alter table public.automod_actions_log enable row level security;
alter table public.automod_actions_log force row level security;
alter table public.content_reports enable row level security;
alter table public.content_reports force row level security;

drop policy if exists automod_rules_manage on public.automod_rules;
create policy automod_rules_manage on public.automod_rules for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));
drop policy if exists automod_rules_select on public.automod_rules;
create policy automod_rules_select on public.automod_rules for select to authenticated
  using (public.is_server_member(server_id));

drop policy if exists automod_log_select on public.automod_actions_log;
create policy automod_log_select on public.automod_actions_log for select to authenticated
  using (public.has_server_perm(server_id, 7));

drop policy if exists reports_insert on public.content_reports;
create policy reports_insert on public.content_reports for insert to authenticated
  with check (reporter_id = auth.uid());
drop policy if exists reports_select on public.content_reports;
create policy reports_select on public.content_reports for select to authenticated
  using (reporter_id = auth.uid() or (server_id is not null and public.has_server_perm(server_id, 7)));

grant select, insert, update, delete on public.automod_rules to authenticated;
grant select, insert on public.automod_actions_log to authenticated;
grant select, insert on public.content_reports to authenticated;

-- ===== P13 Applications / commands =====
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  description text,
  bot_user_id uuid unique references public.profiles(id) on delete set null,
  bot_token_hash text,
  flags int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.application_commands (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  name text not null,
  description text not null default '',
  options jsonb not null default '[]'::jsonb,
  unique (application_id, name)
);

create table if not exists public.server_integrations (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (server_id, application_id)
);

alter table public.applications enable row level security;
alter table public.applications force row level security;
alter table public.application_commands enable row level security;
alter table public.application_commands force row level security;
alter table public.server_integrations enable row level security;
alter table public.server_integrations force row level security;

drop policy if exists apps_own on public.applications;
create policy apps_own on public.applications for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists apps_select_installed on public.applications;
create policy apps_select_installed on public.applications for select to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.server_integrations si
      where si.application_id = applications.id and public.is_server_member(si.server_id)
    )
  );

drop policy if exists app_commands_all on public.application_commands;
create policy app_commands_all on public.application_commands for all to authenticated
  using (exists (select 1 from public.applications a where a.id = application_id and a.owner_id = auth.uid()))
  with check (exists (select 1 from public.applications a where a.id = application_id and a.owner_id = auth.uid()));
drop policy if exists app_commands_select on public.application_commands;
create policy app_commands_select on public.application_commands for select to authenticated
  using (true);

drop policy if exists integrations_manage on public.server_integrations;
create policy integrations_manage on public.server_integrations for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));
drop policy if exists integrations_select on public.server_integrations;
create policy integrations_select on public.server_integrations for select to authenticated
  using (public.is_server_member(server_id));

grant select, insert, update, delete on public.applications, public.application_commands, public.server_integrations to authenticated;

-- ===== P14 Free Nitro entitlements =====
create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sku text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.entitlements enable row level security;
alter table public.entitlements force row level security;
drop policy if exists entitlements_own on public.entitlements;
create policy entitlements_own on public.entitlements for select to authenticated
  using (user_id = auth.uid());
drop policy if exists entitlements_insert_own on public.entitlements;
create policy entitlements_insert_own on public.entitlements for insert to authenticated
  with check (user_id = auth.uid());

grant select, insert on public.entitlements to authenticated;

-- ===== P15 Profile widgets =====
create table if not exists public.profile_widgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  position int not null default 0,
  payload jsonb not null default '{}'::jsonb,
  image_path text,
  created_at timestamptz not null default now()
);

alter table public.profile_widgets enable row level security;
alter table public.profile_widgets force row level security;
drop policy if exists widgets_select on public.profile_widgets;
create policy widgets_select on public.profile_widgets for select to authenticated using (true);
drop policy if exists widgets_own on public.profile_widgets;
create policy widgets_own on public.profile_widgets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.profile_widgets to authenticated;
