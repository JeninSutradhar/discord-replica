-- Phase 7: transfer_ownership + member timeout helpers

create or replace function public.transfer_ownership(p_server_id uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_me uuid := auth.uid();
  v_owner uuid;
begin
  if v_me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select owner_id into v_owner from public.servers
  where id = p_server_id and deleted_at is null;

  if v_owner is null then
    raise exception 'server not found' using errcode = 'P0002';
  end if;
  if v_owner <> v_me then
    raise exception 'only owner can transfer' using errcode = '42501';
  end if;
  if p_new_owner is null or p_new_owner = v_me then
    raise exception 'invalid new owner' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.server_members
    where server_id = p_server_id and user_id = p_new_owner
  ) then
    raise exception 'new owner must be a member' using errcode = 'P0002';
  end if;

  update public.servers set owner_id = p_new_owner where id = p_server_id;

  -- Ensure new owner has a high-priv role: promote by granting all non-everyone roles or create Owner role
  insert into public.server_roles (server_id, name, permissions, position, hoist, mentionable)
  select p_server_id, 'Owner', -1, coalesce(max(position), 0) + 1, true, false
  from public.server_roles where server_id = p_server_id
  and not exists (
    select 1 from public.server_roles r
    where r.server_id = p_server_id and r.name = 'Owner' and r.permissions = -1
  );

  insert into public.server_member_roles (server_id, user_id, role_id)
  select p_server_id, p_new_owner, r.id
  from public.server_roles r
  where r.server_id = p_server_id and r.name = 'Owner' and r.permissions = -1
  on conflict do nothing;
end;
$$;

revoke all on function public.transfer_ownership(uuid, uuid) from public, anon;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;

create or replace function public.is_member_timed_out(p_server_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.server_members sm
    where sm.server_id = p_server_id
      and sm.user_id = coalesce(p_user_id, auth.uid())
      and sm.communication_disabled_until is not null
      and sm.communication_disabled_until > now()
  );
$$;

revoke all on function public.is_member_timed_out(uuid, uuid) from public, anon;
grant execute on function public.is_member_timed_out(uuid, uuid) to authenticated;
