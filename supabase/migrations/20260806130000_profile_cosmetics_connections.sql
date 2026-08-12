-- Profile cosmetics + connected accounts (Discord-like Edit Profile)

alter table public.profiles
  add column if not exists banner_color text,
  add column if not exists nameplate text,
  add column if not exists avatar_decoration text,
  add column if not exists profile_effect text,
  add column if not exists profile_frame text,
  add column if not exists display_name_font text,
  add column if not exists phone text;

alter table public.profiles
  drop constraint if exists profiles_banner_color_hex;
alter table public.profiles
  add constraint profiles_banner_color_hex check (
    banner_color is null or banner_color ~ '^#[0-9A-Fa-f]{6}$'
  );

alter table public.profiles
  drop constraint if exists profiles_nameplate_len;
alter table public.profiles
  add constraint profiles_nameplate_len check (
    nameplate is null or char_length(nameplate) <= 64
  );

alter table public.profiles
  drop constraint if exists profiles_avatar_decoration_len;
alter table public.profiles
  add constraint profiles_avatar_decoration_len check (
    avatar_decoration is null or char_length(avatar_decoration) <= 64
  );

alter table public.profiles
  drop constraint if exists profiles_profile_effect_len;
alter table public.profiles
  add constraint profiles_profile_effect_len check (
    profile_effect is null or char_length(profile_effect) <= 64
  );

alter table public.profiles
  drop constraint if exists profiles_profile_frame_len;
alter table public.profiles
  add constraint profiles_profile_frame_len check (
    profile_frame is null or char_length(profile_frame) <= 64
  );

alter table public.profiles
  drop constraint if exists profiles_display_name_font_len;
alter table public.profiles
  add constraint profiles_display_name_font_len check (
    display_name_font is null or char_length(display_name_font) <= 64
  );

alter table public.profiles
  drop constraint if exists profiles_phone_len;
alter table public.profiles
  add constraint profiles_phone_len check (
    phone is null or char_length(phone) <= 32
  );

create table if not exists public.profile_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null,
  username text not null,
  url text,
  verified boolean not null default false,
  visibility text not null default 'everyone',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_connections_provider_len check (char_length(provider) between 2 and 32),
  constraint profile_connections_username_len check (char_length(username) between 1 and 64),
  constraint profile_connections_visibility_check check (
    visibility in ('everyone', 'friends', 'nobody')
  ),
  constraint profile_connections_user_provider_key unique (user_id, provider)
);

create index if not exists profile_connections_user_pos_idx
  on public.profile_connections (user_id, position);

drop trigger if exists profile_connections_set_updated_at on public.profile_connections;
create trigger profile_connections_set_updated_at
  before update on public.profile_connections
  for each row execute function public.set_updated_at();

alter table public.profile_connections enable row level security;

drop policy if exists profile_connections_select on public.profile_connections;
create policy profile_connections_select on public.profile_connections
  for select to authenticated
  using (
    user_id = auth.uid()
    or visibility = 'everyone'
  );

drop policy if exists profile_connections_insert on public.profile_connections;
create policy profile_connections_insert on public.profile_connections
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists profile_connections_update on public.profile_connections;
create policy profile_connections_update on public.profile_connections
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists profile_connections_delete on public.profile_connections;
create policy profile_connections_delete on public.profile_connections
  for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.profile_connections to authenticated;
