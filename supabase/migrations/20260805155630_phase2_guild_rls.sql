-- Phase 2c: RLS for guild tables

alter table public.servers enable row level security;
alter table public.servers force row level security;
alter table public.server_roles enable row level security;
alter table public.server_roles force row level security;
alter table public.server_members enable row level security;
alter table public.server_members force row level security;
alter table public.server_member_roles enable row level security;
alter table public.server_member_roles force row level security;
alter table public.server_bans enable row level security;
alter table public.server_bans force row level security;
alter table public.channels enable row level security;
alter table public.channels force row level security;
alter table public.channel_permission_overwrites enable row level security;
alter table public.channel_permission_overwrites force row level security;
alter table public.invites enable row level security;
alter table public.invites force row level security;
alter table public.invite_uses enable row level security;
alter table public.invite_uses force row level security;

-- servers
create policy servers_select_member_or_discoverable
  on public.servers for select to authenticated
  using (
    deleted_at is null
    and (
      public.is_server_member(id)
      or is_discoverable
    )
  );

create policy servers_update_manage
  on public.servers for update to authenticated
  using (public.has_server_perm(id, 5)) -- MANAGE_SERVER
  with check (public.has_server_perm(id, 5));

create policy servers_delete_owner
  on public.servers for delete to authenticated
  using (owner_id = (select auth.uid()));

-- server_roles
create policy server_roles_select_member
  on public.server_roles for select to authenticated
  using (public.is_server_member(server_id));

create policy server_roles_insert_manage
  on public.server_roles for insert to authenticated
  with check (public.has_server_perm(server_id, 28)); -- MANAGE_ROLES

create policy server_roles_update_manage
  on public.server_roles for update to authenticated
  using (public.has_server_perm(server_id, 28))
  with check (public.has_server_perm(server_id, 28));

create policy server_roles_delete_manage
  on public.server_roles for delete to authenticated
  using (public.has_server_perm(server_id, 28) and not is_everyone);

-- server_members
create policy server_members_select_same_server
  on public.server_members for select to authenticated
  using (public.is_server_member(server_id));

create policy server_members_delete_self_or_kick
  on public.server_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.has_server_perm(server_id, 1) -- KICK_MEMBERS
  );

create policy server_members_update_self_or_mod
  on public.server_members for update to authenticated
  using (
    user_id = (select auth.uid())
    or public.has_server_perm(server_id, 27) -- MANAGE_NICKNAMES
    or public.has_server_perm(server_id, 40) -- MODERATE_MEMBERS
  )
  with check (
    user_id = (select auth.uid())
    or public.has_server_perm(server_id, 27)
    or public.has_server_perm(server_id, 40)
  );

-- Inserts via RPC only (no direct insert policy for members)

-- server_member_roles
create policy server_member_roles_select_member
  on public.server_member_roles for select to authenticated
  using (public.is_server_member(server_id));

create policy server_member_roles_write_manage
  on public.server_member_roles for all to authenticated
  using (public.has_server_perm(server_id, 28))
  with check (public.has_server_perm(server_id, 28));

-- server_bans
create policy server_bans_select_ban_perm
  on public.server_bans for select to authenticated
  using (public.has_server_perm(server_id, 2)); -- BAN_MEMBERS

create policy server_bans_write_ban_perm
  on public.server_bans for all to authenticated
  using (public.has_server_perm(server_id, 2))
  with check (public.has_server_perm(server_id, 2));

-- channels
create policy channels_select_view
  on public.channels for select to authenticated
  using (
    deleted_at is null
    and server_id is not null
    and public.has_perm(id, 10) -- VIEW_CHANNEL
  );

create policy channels_insert_manage
  on public.channels for insert to authenticated
  with check (
    server_id is not null
    and public.has_server_perm(server_id, 4) -- MANAGE_CHANNELS
  );

create policy channels_update_manage
  on public.channels for update to authenticated
  using (server_id is not null and public.has_server_perm(server_id, 4))
  with check (server_id is not null and public.has_server_perm(server_id, 4));

create policy channels_delete_manage
  on public.channels for delete to authenticated
  using (server_id is not null and public.has_server_perm(server_id, 4));

-- overwrites
create policy overwrites_select_view_channel
  on public.channel_permission_overwrites for select to authenticated
  using (public.has_perm(channel_id, 10));

create policy overwrites_write_manage_roles
  on public.channel_permission_overwrites for all to authenticated
  using (
    public.has_perm(channel_id, 28) -- MANAGE_ROLES in channel context via server
  )
  with check (public.has_perm(channel_id, 28));

-- Fix overwrites: MANAGE_ROLES is server bit 28; use has_server_perm via channel
drop policy if exists overwrites_write_manage_roles on public.channel_permission_overwrites;
create policy overwrites_write_manage_roles
  on public.channel_permission_overwrites for all to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id
        and public.has_server_perm(c.server_id, 28)
    )
  )
  with check (
    exists (
      select 1 from public.channels c
      where c.id = channel_id
        and public.has_server_perm(c.server_id, 28)
    )
  );

-- invites: members with CREATE_INSTANT_INVITE can create; preview via code for authenticated
create policy invites_select_member_or_code
  on public.invites for select to authenticated
  using (
    public.is_server_member(server_id)
    or true -- allow code lookup for redeem preview (filtered in API); tighten later
  );

-- Tighten: allow select if member OR if querying by exact code is hard in RLS.
-- For Phase 2: members see invites; public preview uses service or security definer RPC.
drop policy if exists invites_select_member_or_code on public.invites;
create policy invites_select_member
  on public.invites for select to authenticated
  using (public.is_server_member(server_id));

create policy invites_insert_create_invite
  on public.invites for insert to authenticated
  with check (
    public.has_server_perm(server_id, 0) -- CREATE_INSTANT_INVITE
    and inviter_id = (select auth.uid())
  );

create policy invites_delete_creator_or_manage
  on public.invites for delete to authenticated
  using (
    inviter_id = (select auth.uid())
    or public.has_server_perm(server_id, 5)
  );

create policy invite_uses_select_manage
  on public.invite_uses for select to authenticated
  using (
    exists (
      select 1 from public.invites i
      where i.id = invite_id and public.has_server_perm(i.server_id, 5)
    )
  );

-- Grants
grant select, update, delete on table public.servers to authenticated;
grant select, insert, update, delete on table public.server_roles to authenticated;
grant select, update, delete on table public.server_members to authenticated;
grant select, insert, update, delete on table public.server_member_roles to authenticated;
grant select, insert, update, delete on table public.server_bans to authenticated;
grant select, insert, update, delete on table public.channels to authenticated;
grant select, insert, update, delete on table public.channel_permission_overwrites to authenticated;
grant select, insert, delete on table public.invites to authenticated;
grant select on table public.invite_uses to authenticated;

-- Invite preview helper (security definer) for non-members
create or replace function app.get_invite_preview(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  inv public.invites%rowtype;
  srv public.servers%rowtype;
  ch public.channels%rowtype;
begin
  select * into inv from public.invites where code = lower(trim(p_code))::extensions.citext;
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
    select * into ch from public.channels where id = inv.channel_id;
  end if;

  return jsonb_build_object(
    'code', inv.code,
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

create or replace function public.get_invite_preview(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$ select app.get_invite_preview(p_code); $$;

grant execute on function public.get_invite_preview(text) to authenticated, anon;
