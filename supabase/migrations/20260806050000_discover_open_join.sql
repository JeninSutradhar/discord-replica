-- Open-join for discoverable servers (Discover page)
create or replace function app.join_discoverable_server(p_server_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  srv public.servers%rowtype;
  already boolean;
  ch_id uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into srv from public.servers where id = p_server_id;
  if not found then
    raise exception 'server not found' using errcode = 'P0002';
  end if;

  if not coalesce(srv.is_discoverable, false) then
    raise exception 'server is not discoverable' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.server_bans b
    where b.server_id = p_server_id and b.user_id = uid
  ) then
    raise exception 'banned from server' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.server_members m
    where m.server_id = p_server_id and m.user_id = uid
  ) into already;

  if not already then
    insert into public.server_members (server_id, user_id)
    values (p_server_id, uid);

    update public.servers
    set approximate_member_count = approximate_member_count + 1
    where id = p_server_id;
  end if;

  ch_id := srv.system_channel_id;
  if ch_id is null then
    select c.id into ch_id
    from public.channels c
    where c.server_id = p_server_id
      and c.type in ('guild_text', 'guild_announcement', 'guild_forum')
    order by c.position asc
    limit 1;
  end if;

  return jsonb_build_object(
    'server_id', p_server_id,
    'channel_id', ch_id,
    'already_member', already
  );
end;
$$;

create or replace function public.join_discoverable_server(p_server_id uuid)
returns jsonb
language sql
security definer
set search_path = public
as $$ select app.join_discoverable_server(p_server_id); $$;

revoke all on function public.join_discoverable_server(uuid) from public;
revoke execute on function public.join_discoverable_server(uuid) from anon, public;
grant execute on function public.join_discoverable_server(uuid) to authenticated;
