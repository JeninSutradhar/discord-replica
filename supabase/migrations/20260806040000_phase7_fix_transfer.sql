-- Phase 7 fix: transfer_ownership idempotent Owner role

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
  v_role_id uuid;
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

  select id into v_role_id from public.server_roles
  where server_id = p_server_id and name = 'Owner' and permissions = -1
  limit 1;

  if v_role_id is null then
    insert into public.server_roles (server_id, name, permissions, position, hoist, mentionable)
    select p_server_id, 'Owner', -1, coalesce(max(position), 0) + 1, true, false
    from public.server_roles where server_id = p_server_id
    returning id into v_role_id;
  end if;

  insert into public.server_member_roles (server_id, user_id, role_id)
  values (p_server_id, p_new_owner, v_role_id)
  on conflict do nothing;
end;
$$;
