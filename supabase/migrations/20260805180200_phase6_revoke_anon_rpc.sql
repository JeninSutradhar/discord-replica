-- Phase 6 advisors: revoke EXECUTE on SECURITY DEFINER helpers from anon/public.
-- Authenticated grants remain for intentional client/API RPCs.
-- Trigger-only helpers are revoked from authenticated as well.

revoke execute on function public.bump_dm_last_message_id() from anon, public, authenticated;
revoke execute on function public.create_dm(uuid) from anon, public;
revoke execute on function public.friends_with(uuid, uuid) from anon, public;
revoke execute on function public.is_blocked_either(uuid, uuid) from anon, public;
revoke execute on function public.is_dm_participant(uuid, uuid) from anon, public;
revoke execute on function public.soft_delete_dm_message(uuid) from anon, public;
revoke execute on function public.soft_delete_message(uuid) from anon, public;
revoke execute on function public.can_view_message(uuid, uuid) from anon, public;
revoke execute on function public.channel_permissions(uuid, uuid) from anon, public;
revoke execute on function public.append_audit_log(uuid, int, text, uuid, text, jsonb, jsonb) from anon, public;
revoke execute on function public.create_server(text, text) from anon, public;
revoke execute on function public.redeem_invite(text) from anon, public;
revoke execute on function public.is_server_member(uuid, uuid) from anon, public;
revoke execute on function public.has_perm(uuid, int, uuid) from anon, public;
revoke execute on function public.has_server_perm(uuid, int, uuid) from anon, public;

grant execute on function public.create_dm(uuid) to authenticated;
grant execute on function public.friends_with(uuid, uuid) to authenticated;
grant execute on function public.is_blocked_either(uuid, uuid) to authenticated;
grant execute on function public.is_dm_participant(uuid, uuid) to authenticated;
grant execute on function public.soft_delete_dm_message(uuid) to authenticated;
grant execute on function public.soft_delete_message(uuid) to authenticated;
grant execute on function public.can_view_message(uuid, uuid) to authenticated;
grant execute on function public.channel_permissions(uuid, uuid) to authenticated;
grant execute on function public.append_audit_log(uuid, int, text, uuid, text, jsonb, jsonb) to authenticated;
grant execute on function public.create_server(text, text) to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.is_server_member(uuid, uuid) to authenticated;
grant execute on function public.has_perm(uuid, int, uuid) to authenticated;
grant execute on function public.has_server_perm(uuid, int, uuid) to authenticated;

-- Public invite preview stays available to anon + authenticated
revoke execute on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- Harden audit log writer: caller must be a server member
create or replace function public.append_audit_log(
  p_server_id uuid,
  p_action_type int,
  p_target_type text default null,
  p_target_id uuid default null,
  p_reason text default null,
  p_changes jsonb default '[]'::jsonb,
  p_options jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_id uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not exists (
    select 1 from public.server_members sm
    where sm.server_id = p_server_id and sm.user_id = v_uid
  ) then
    raise exception 'not a server member';
  end if;
  insert into public.audit_log_entries (
    server_id, actor_id, action_type, target_type, target_id, changes, reason, options
  ) values (
    p_server_id, v_uid, p_action_type, p_target_type, p_target_id,
    coalesce(p_changes, '[]'::jsonb), p_reason, coalesce(p_options, '{}'::jsonb)
  ) returning id into v_id;
  return v_id;
end;
$$;
