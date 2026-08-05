-- Fix invite preview/redeem under FORCE RLS + citext lookup

create or replace function app.get_invite_preview(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
set row_security = off
as $$
declare
  inv public.invites%rowtype;
  srv public.servers%rowtype;
  ch public.channels%rowtype;
  normalized text := lower(trim(p_code));
begin
  if normalized is null or normalized = '' then
    return null;
  end if;

  select * into inv
  from public.invites i
  where i.code = normalized::citext;

  if not found then
    return null;
  end if;

  if inv.expires_at is not null and inv.expires_at < now() then
    return jsonb_build_object('expired', true);
  end if;
  if inv.max_uses > 0 and inv.uses >= inv.max_uses then
    return jsonb_build_object('expired', true);
  end if;

  select * into srv from public.servers where id = inv.server_id and deleted_at is null;
  if not found then
    return null;
  end if;

  if inv.channel_id is not null then
    select * into ch from public.channels where id = inv.channel_id and deleted_at is null;
  end if;

  return jsonb_build_object(
    'code', inv.code::text,
    'server', jsonb_build_object(
      'id', srv.id,
      'name', srv.name,
      'icon_path', srv.icon_path,
      'approximate_member_count', srv.approximate_member_count
    ),
    'channel', case when ch.id is null then null else jsonb_build_object(
      'id', ch.id,
      'name', ch.name,
      'type', ch.type
    ) end
  );
end;
$$;

create or replace function app.redeem_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
set row_security = off
as $$
declare
  uid uuid := auth.uid();
  inv public.invites%rowtype;
  already boolean;
  normalized text := lower(trim(p_code));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into inv
  from public.invites i
  where i.code = normalized::citext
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
