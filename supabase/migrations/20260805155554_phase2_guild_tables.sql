-- Phase 2a: guild tables + enums

create schema if not exists app;
revoke all on schema app from public;
revoke all on schema app from anon, authenticated;

do $$ begin
  create type public.channel_type as enum (
    'guild_text', 'guild_voice', 'guild_category', 'guild_announcement',
    'guild_stage', 'guild_forum', 'dm', 'group_dm'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.overwrite_target_type as enum ('role', 'member');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.invite_target_type as enum ('stream', 'embedded_application', 'none');
exception when duplicate_object then null;
end $$;

create table public.servers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  description text,
  icon_path text,
  banner_path text,
  splash_path text,
  discovery_splash_path text,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  afk_channel_id uuid,
  afk_timeout int not null default 300,
  system_channel_id uuid,
  system_channel_flags int not null default 0,
  rules_channel_id uuid,
  public_updates_channel_id uuid,
  verification_level smallint not null default 0,
  default_message_notifications smallint not null default 0,
  explicit_content_filter smallint not null default 0,
  mfa_level smallint not null default 0,
  nsfw_level smallint not null default 0,
  premium_tier smallint not null default 0,
  premium_subscription_count int not null default 0,
  preferred_locale text not null default 'en-US',
  features text[] not null default '{}',
  max_members int,
  max_presences int,
  approximate_member_count int not null default 1,
  approximate_presence_count int not null default 0,
  vanity_code extensions.citext,
  is_discoverable boolean not null default false,
  discovery_enabled boolean not null default false,
  widget_enabled boolean not null default false,
  widget_channel_id uuid,
  safety_alerts_channel_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index servers_vanity_code_key on public.servers (vanity_code) where vanity_code is not null;
create index servers_owner_id_idx on public.servers (owner_id);

create trigger servers_set_updated_at
  before update on public.servers
  for each row execute function public.set_updated_at();

create table public.server_roles (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  name text not null,
  color int not null default 0,
  hoist boolean not null default false,
  icon_path text,
  unicode_emoji text,
  position int not null default 0,
  permissions bigint not null default 0,
  managed boolean not null default false,
  mentionable boolean not null default false,
  is_everyone boolean not null default false,
  created_at timestamptz not null default now(),
  unique (server_id, name)
);

create unique index server_roles_everyone_uq
  on public.server_roles (server_id) where is_everyone;
create index server_roles_server_position_idx
  on public.server_roles (server_id, position);

create table public.server_members (
  server_id uuid not null references public.servers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  nickname text,
  avatar_path text,
  banner_path text,
  bio text,
  accent_color text,
  joined_at timestamptz not null default now(),
  premium_since timestamptz,
  deaf boolean not null default false,
  mute boolean not null default false,
  flags int not null default 0,
  communication_disabled_until timestamptz,
  pending boolean not null default false,
  primary key (server_id, user_id)
);

create index server_members_user_id_idx on public.server_members (user_id);

create table public.server_member_roles (
  server_id uuid not null,
  user_id uuid not null,
  role_id uuid not null references public.server_roles (id) on delete cascade,
  primary key (server_id, user_id, role_id),
  foreign key (server_id, user_id) references public.server_members (server_id, user_id) on delete cascade
);

create index server_member_roles_role_id_idx on public.server_member_roles (role_id);

create table public.server_bans (
  server_id uuid not null references public.servers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text,
  banned_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

create table public.channels (
  id uuid primary key default gen_random_uuid(),
  server_id uuid references public.servers (id) on delete cascade,
  type public.channel_type not null,
  name text,
  topic text,
  position int not null default 0,
  parent_id uuid references public.channels (id) on delete set null,
  nsfw boolean not null default false,
  rate_limit_per_user int not null default 0,
  bitrate int,
  user_limit int,
  rtc_region text,
  video_quality_mode smallint,
  default_auto_archive_duration int,
  default_reaction_emoji text,
  default_sort_order smallint,
  default_forum_layout smallint,
  available_tags jsonb not null default '[]'::jsonb,
  flags int not null default 0,
  last_message_id uuid,
  last_pin_timestamp timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint channels_guild_name_check check (
    type in ('dm', 'group_dm') or (name is not null and char_length(name) between 1 and 100)
  )
);

create index channels_server_position_idx
  on public.channels (server_id, position)
  where deleted_at is null;
create index channels_parent_id_idx on public.channels (parent_id);

create trigger channels_set_updated_at
  before update on public.channels
  for each row execute function public.set_updated_at();

-- Deferred FKs from servers → channels
alter table public.servers
  add constraint servers_afk_channel_id_fkey
    foreign key (afk_channel_id) references public.channels (id) on delete set null,
  add constraint servers_system_channel_id_fkey
    foreign key (system_channel_id) references public.channels (id) on delete set null,
  add constraint servers_rules_channel_id_fkey
    foreign key (rules_channel_id) references public.channels (id) on delete set null,
  add constraint servers_public_updates_channel_id_fkey
    foreign key (public_updates_channel_id) references public.channels (id) on delete set null,
  add constraint servers_widget_channel_id_fkey
    foreign key (widget_channel_id) references public.channels (id) on delete set null,
  add constraint servers_safety_alerts_channel_id_fkey
    foreign key (safety_alerts_channel_id) references public.channels (id) on delete set null;

create table public.channel_permission_overwrites (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  target_type public.overwrite_target_type not null,
  target_id uuid not null,
  allow bigint not null default 0,
  deny bigint not null default 0,
  unique (channel_id, target_type, target_id)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext not null unique,
  server_id uuid not null references public.servers (id) on delete cascade,
  channel_id uuid references public.channels (id) on delete set null,
  inviter_id uuid references public.profiles (id) on delete set null,
  target_type public.invite_target_type not null default 'none',
  target_user_id uuid references public.profiles (id) on delete set null,
  max_age int not null default 86400,
  max_uses int not null default 0,
  uses int not null default 0,
  temporary boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index invites_server_id_idx on public.invites (server_id);

create table public.invite_uses (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null references public.invites (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  joined_at timestamptz not null default now()
);

create index invite_uses_invite_id_idx on public.invite_uses (invite_id);
