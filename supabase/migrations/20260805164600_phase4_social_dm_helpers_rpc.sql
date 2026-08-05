-- Phase 4b: social/DM helpers + create_dm / soft_delete_dm_message RPCs

create or replace function app.is_blocked_either(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = p_a and b.blocked_id = p_b)
       or (b.blocker_id = p_b and b.blocked_id = p_a)
  );
$$;

create or replace function app.friends_with(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.user_a = least(p_a, p_b) and f.user_b = greatest(p_a, p_b))
      )
  );
$$;

create or replace function app.is_dm_participant(p_dm_channel_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.dm_participants p
    where p.dm_channel_id = p_dm_channel_id
      and p.user_id = p_user_id
  );
$$;

create or replace function app.create_dm(p_recipient_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_dm_id uuid;
begin
  if v_me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_recipient_id is null or p_recipient_id = v_me then
    raise exception 'invalid recipient' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_recipient_id and deleted_at is null) then
    raise exception 'recipient not found' using errcode = 'P0002';
  end if;
  if app.is_blocked_either(v_me, p_recipient_id) then
    raise exception 'blocked' using errcode = '42501';
  end if;

  v_a := least(v_me, p_recipient_id);
  v_b := greatest(v_me, p_recipient_id);

  select dm_channel_id into v_dm_id
  from public.dm_channel_pairs
  where user_a = v_a and user_b = v_b;

  if v_dm_id is not null then
    -- unhide for caller if previously closed
    update public.dm_participants
       set hidden = false
     where dm_channel_id = v_dm_id and user_id = v_me;
    return v_dm_id;
  end if;

  insert into public.dm_channels (is_group)
  values (false)
  returning id into v_dm_id;

  insert into public.dm_participants (dm_channel_id, user_id)
  values (v_dm_id, v_me), (v_dm_id, p_recipient_id);

  insert into public.dm_channel_pairs (user_a, user_b, dm_channel_id)
  values (v_a, v_b, v_dm_id);

  return v_dm_id;
end;
$$;

create or replace function public.create_dm(p_recipient_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  return app.create_dm(p_recipient_id);
end;
$$;

create or replace function app.soft_delete_dm_message(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_me uuid := auth.uid();
  v_author uuid;
  v_dm uuid;
begin
  if v_me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select author_id, dm_channel_id into v_author, v_dm
  from public.dm_messages
  where id = p_message_id and deleted_at is null;

  if v_dm is null then
    return false;
  end if;

  if v_author <> v_me then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not app.is_dm_participant(v_dm, v_me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.dm_messages
     set deleted_at = now()
   where id = p_message_id;

  return true;
end;
$$;

create or replace function public.soft_delete_dm_message(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return app.soft_delete_dm_message(p_message_id);
end;
$$;

-- Convenience wrappers used by API (mirror phase2 pattern)
create or replace function public.is_dm_participant(p_dm_channel_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select app.is_dm_participant(p_dm_channel_id, p_user_id);
$$;

create or replace function public.friends_with(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select app.friends_with(p_a, p_b);
$$;

create or replace function public.is_blocked_either(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select app.is_blocked_either(p_a, p_b);
$$;

revoke all on function app.is_blocked_either(uuid, uuid) from public, anon, authenticated;
revoke all on function app.friends_with(uuid, uuid) from public, anon, authenticated;
revoke all on function app.is_dm_participant(uuid, uuid) from public, anon, authenticated;
revoke all on function app.create_dm(uuid) from public, anon, authenticated;
revoke all on function app.soft_delete_dm_message(uuid) from public, anon, authenticated;

grant execute on function public.create_dm(uuid) to authenticated;
grant execute on function public.soft_delete_dm_message(uuid) to authenticated;
grant execute on function public.is_dm_participant(uuid, uuid) to authenticated;
grant execute on function public.friends_with(uuid, uuid) to authenticated;
grant execute on function public.is_blocked_either(uuid, uuid) to authenticated;

revoke all on function public.create_dm(uuid) from anon;
revoke all on function public.soft_delete_dm_message(uuid) from anon;
revoke all on function public.is_dm_participant(uuid, uuid) from anon;
revoke all on function public.friends_with(uuid, uuid) from anon;
revoke all on function public.is_blocked_either(uuid, uuid) from anon;
