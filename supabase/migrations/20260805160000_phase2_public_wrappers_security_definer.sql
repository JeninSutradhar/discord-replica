-- Fix: public wrappers must be SECURITY DEFINER (authenticated has no USAGE on schema app)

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

create or replace function public.create_server(p_name text, p_icon_path text default null)
returns jsonb
language sql
security definer
set search_path = public
as $$ select app.create_server(p_name, p_icon_path); $$;

create or replace function public.redeem_invite(p_code text)
returns jsonb
language sql
security definer
set search_path = public
as $$ select app.redeem_invite(p_code); $$;

create or replace function public.get_invite_preview(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$ select app.get_invite_preview(p_code); $$;

revoke all on function public.is_server_member(uuid, uuid) from public;
revoke all on function public.has_perm(uuid, int, uuid) from public;
revoke all on function public.has_server_perm(uuid, int, uuid) from public;
revoke all on function public.create_server(text, text) from public;
revoke all on function public.redeem_invite(text) from public;
revoke all on function public.get_invite_preview(text) from public;

grant execute on function public.is_server_member(uuid, uuid) to authenticated;
grant execute on function public.has_perm(uuid, int, uuid) to authenticated;
grant execute on function public.has_server_perm(uuid, int, uuid) to authenticated;
grant execute on function public.create_server(text, text) to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.get_invite_preview(text) to authenticated, anon;
