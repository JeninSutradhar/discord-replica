-- Phase 2b: permission helpers (app schema) + create_server / redeem_invite RPCs

create or replace function app.default_everyone_permissions()
returns bigint
language sql
immutable
set search_path = public
as $$
  select (
    (1::bigint << 0)   -- CREATE_INSTANT_INVITE
    | (1::bigint << 6) -- ADD_REACTIONS
    | (1::bigint << 10) -- VIEW_CHANNEL
    | (1::bigint << 11) -- SEND_MESSAGES
    | (1::bigint << 14) -- EMBED_LINKS
    | (1::bigint << 15) -- ATTACH_FILES
    | (1::bigint << 16) -- READ_MESSAGE_HISTORY
    | (1::bigint << 18) -- USE_EXTERNAL_EMOJIS
    | (1::bigint << 20) -- CONNECT
    | (1::bigint << 21) -- SPEAK
    | (1::bigint << 25) -- USE_VAD
    | (1::bigint << 26) -- CHANGE_NICKNAME
    | (1::bigint << 35) -- CREATE_PUBLIC_THREADS
    | (1::bigint << 37) -- USE_EXTERNAL_STICKERS
    | (1::bigint << 38) -- SEND_MESSAGES_IN_THREADS
  );
$$;

create or replace function app.is_server_member(p_server_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.server_members m
    join public.servers s on s.id = m.server_id
    where m.server_id = p_server_id
      and m.user_id = p_user_id
      and s.deleted_at is null
  );
$$;

create or replace function app.is_server_owner(p_server_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.servers s
    where s.id = p_server_id
      and s.owner_id = p_user_id
      and s.deleted_at is null
  );
$$;

create or replace function app.member_base_permissions(p_server_id uuid, p_user_id uuid default auth.uid())
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  perms bigint := 0;
begin
  if not app.is_server_member(p_server_id, p_user_id) then
    return 0;
  end if;

  if app.is_server_owner(p_server_id, p_user_id) then
    return -1; -- all bits (sentinel; treated as admin)
  end if;

  select coalesce(bit_or(r.permissions), 0)
    into perms
  from public.server_roles r
  where r.server_id = p_server_id
    and (
      r.is_everyone
      or exists (
        select 1 from public.server_member_roles mr
        where mr.server_id = p_server_id
          and mr.user_id = p_user_id
          and mr.role_id = r.id
      )
    );

  return perms;
end;
$$;

create or replace function app.channel_permissions(p_channel_id uuid, p_user_id uuid default auth.uid())
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_server_id uuid;
  perms bigint;
  everyone_id uuid;
  allow_acc bigint := 0;
  deny_acc bigint := 0;
  ow record;
  member_allow bigint := 0;
  member_deny bigint := 0;
begin
  select c.server_id into v_server_id
  from public.channels c
  where c.id = p_channel_id and c.deleted_at is null;

  if v_server_id is null then
    return 0;
  end if;

  if app.is_server_owner(v_server_id, p_user_id) then
    return -1;
  end if;

  perms := app.member_base_permissions(v_server_id, p_user_id);
  if perms = -1 or (perms & (1::bigint << 3)) <> 0 then -- ADMINISTRATOR
    return -1;
  end if;

  select r.id into everyone_id
  from public.server_roles r
  where r.server_id = v_server_id and r.is_everyone
  limit 1;

  -- @everyone overwrite
  select o.allow, o.deny into member_allow, member_deny
  from public.channel_permission_overwrites o
  where o.channel_id = p_channel_id
    and o.target_type = 'role'
    and o.target_id = everyone_id;

  if found then
    perms := (perms & ~coalesce(member_deny, 0)) | coalesce(member_allow, 0);
  end if;

  -- role overwrites (non-everyone)
  for ow in
    select o.allow, o.deny
    from public.channel_permission_overwrites o
    join public.server_member_roles mr
      on mr.role_id = o.target_id
     and mr.server_id = v_server_id
     and mr.user_id = p_user_id
    where o.channel_id = p_channel_id
      and o.target_type = 'role'
      and o.target_id is distinct from everyone_id
  loop
    deny_acc := deny_acc | ow.deny;
    allow_acc := allow_acc | ow.allow;
  end loop;
  perms := (perms & ~deny_acc) | allow_acc;

  -- member overwrite
  select o.allow, o.deny into member_allow, member_deny
  from public.channel_permission_overwrites o
  where o.channel_id = p_channel_id
    and o.target_type = 'member'
    and o.target_id = p_user_id;

  if found then
    perms := (perms & ~coalesce(member_deny, 0)) | coalesce(member_allow, 0);
  end if;

  return perms;
end;
$$;

create or replace function app.has_perm(p_channel_id uuid, p_bit int, p_user_id uuid default auth.uid())
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  perms bigint;
begin
  if p_user_id is null then
    return false;
  end if;
  perms := app.channel_permissions(p_channel_id, p_user_id);
  if perms = -1 then
    return true;
  end if;
  return (perms & (1::bigint << p_bit)) <> 0;
end;
$$;

create or replace function app.has_server_perm(p_server_id uuid, p_bit int, p_user_id uuid default auth.uid())
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  perms bigint;
begin
  if p_user_id is null then
    return false;
  end if;
  if app.is_server_owner(p_server_id, p_user_id) then
    return true;
  end if;
  perms := app.member_base_permissions(p_server_id, p_user_id);
  if perms = -1 or (perms & (1::bigint << 3)) <> 0 then
    return true;
  end if;
  return (perms & (1::bigint << p_bit)) <> 0;
end;
$$;

-- Public wrappers for RLS/RPC (SECURITY DEFINER: callers lack USAGE on schema app)
create or replace function public.is_server_member(p_server_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select app.is_server_member(p_server_id, p_user_id); $$;

create or replace function public.has_perm(p_channel_id uuid, p_bit int, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select app.has_perm(p_channel_id, p_bit, p_user_id); $$;

create or replace function public.has_server_perm(p_server_id uuid, p_bit int, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select app.has_server_perm(p_server_id, p_bit, p_user_id); $$;

grant execute on function public.is_server_member(uuid, uuid) to authenticated;
grant execute on function public.has_perm(uuid, int, uuid) to authenticated;
grant execute on function public.has_server_perm(uuid, int, uuid) to authenticated;

create or replace function app.create_server(p_name text, p_icon_path text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  uid uuid := auth.uid();
  v_server public.servers%rowtype;
  v_everyone_id uuid;
  v_general_id uuid;
  v_voice_id uuid;
  slug text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 100 then
    raise exception 'invalid server name' using errcode = '22023';
  end if;

  insert into public.servers (name, icon_path, owner_id)
  values (trim(p_name), p_icon_path, uid)
  returning * into v_server;

  insert into public.server_roles (server_id, name, permissions, position, is_everyone)
  values (v_server.id, '@everyone', app.default_everyone_permissions(), 0, true)
  returning id into v_everyone_id;

  insert into public.server_members (server_id, user_id)
  values (v_server.id, uid);

  insert into public.channels (server_id, type, name, position)
  values (v_server.id, 'guild_text', 'general', 0)
  returning id into v_general_id;

  insert into public.channels (server_id, type, name, position)
  values (v_server.id, 'guild_voice', 'General', 1)
  returning id into v_voice_id;

  update public.servers
  set system_channel_id = v_general_id,
      approximate_member_count = 1
  where id = v_server.id;

  return jsonb_build_object(
    'server_id', v_server.id,
    'default_channel_id', v_general_id,
    'everyone_role_id', v_everyone_id,
    'voice_channel_id', v_voice_id
  );
end;
$$;

create or replace function public.create_server(p_name text, p_icon_path text default null)
returns jsonb
language sql
security definer
set search_path = public
as $$ select app.create_server(p_name, p_icon_path); $$;

grant execute on function public.create_server(text, text) to authenticated;

create or replace function app.redeem_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inv public.invites%rowtype;
  already boolean;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into inv
  from public.invites i
  where i.code = lower(trim(p_code))::extensions.citext
  for update;

  if not found then
    raise exception 'invite not found' using errcode = 'P0002';
  end if;

  if inv.expires_at is not null and inv.expires_at < now() then
    raise exception 'invite expired' using errcode = 'P0001';
  end if;

  if inv.max_uses > 0 and inv.uses >= inv.max_uses then
    raise exception 'invite max uses reached' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.server_bans b
    where b.server_id = inv.server_id and b.user_id = uid
  ) then
    raise exception 'banned from server' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.server_members m
    where m.server_id = inv.server_id and m.user_id = uid
  ) into already;

  if already then
    return jsonb_build_object(
      'server_id', inv.server_id,
      'channel_id', inv.channel_id,
      'already_member', true
    );
  end if;

  insert into public.server_members (server_id, user_id)
  values (inv.server_id, uid);

  update public.invites
  set uses = uses + 1
  where id = inv.id;

  insert into public.invite_uses (invite_id, user_id)
  values (inv.id, uid);

  update public.servers
  set approximate_member_count = approximate_member_count + 1
  where id = inv.server_id;

  return jsonb_build_object(
    'server_id', inv.server_id,
    'channel_id', inv.channel_id,
    'already_member', false
  );
end;
$$;

create or replace function public.redeem_invite(p_code text)
returns jsonb
language sql
security definer
set search_path = public
as $$ select app.redeem_invite(p_code); $$;

grant execute on function public.redeem_invite(text) to authenticated;

create or replace function app.generate_invite_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..8 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$$;
