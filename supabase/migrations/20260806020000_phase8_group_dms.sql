-- Phase 8: group DMs

create or replace function public.create_group_dm(p_recipient_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_me uuid := auth.uid();
  v_dm_id uuid;
  v_uid uuid;
  v_name text;
begin
  if v_me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_recipient_ids is null or cardinality(p_recipient_ids) < 1 or cardinality(p_recipient_ids) > 9 then
    raise exception 'group dm requires 1-9 other recipients' using errcode = '22023';
  end if;

  foreach v_uid in array p_recipient_ids loop
    if v_uid = v_me then
      raise exception 'cannot include self in recipients' using errcode = '22023';
    end if;
    if not exists (select 1 from public.profiles where id = v_uid and deleted_at is null) then
      raise exception 'recipient not found' using errcode = 'P0002';
    end if;
    if public.is_blocked_either(v_me, v_uid) then
      raise exception 'blocked' using errcode = '42501';
    end if;
  end loop;

  select string_agg(display_name, ', ' order by display_name)
    into v_name
  from public.profiles
  where id = any (p_recipient_ids || array[v_me]);

  insert into public.dm_channels (is_group, name, owner_id)
  values (true, left(coalesce(v_name, 'Group DM'), 100), v_me)
  returning id into v_dm_id;

  insert into public.dm_participants (dm_channel_id, user_id)
  values (v_dm_id, v_me);

  foreach v_uid in array p_recipient_ids loop
    insert into public.dm_participants (dm_channel_id, user_id)
    values (v_dm_id, v_uid)
    on conflict do nothing;
  end loop;

  return v_dm_id;
end;
$$;

revoke all on function public.create_group_dm(uuid[]) from public, anon;
grant execute on function public.create_group_dm(uuid[]) to authenticated;

-- Ensure dm_channels has owner_id / name if missing
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'dm_channels' and column_name = 'owner_id'
  ) then
    alter table public.dm_channels add column owner_id uuid references public.profiles(id) on delete set null;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'dm_channels' and column_name = 'name'
  ) then
    alter table public.dm_channels add column name text;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'dm_channels' and column_name = 'icon_path'
  ) then
    alter table public.dm_channels add column icon_path text;
  end if;
end $$;
