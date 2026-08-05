-- Revoke anon EXECUTE on sensitive SECURITY DEFINER RPCs (keep invite preview public)

revoke execute on function public.create_server(text, text) from anon, public;
revoke execute on function public.redeem_invite(text) from anon, public;
revoke execute on function public.is_server_member(uuid, uuid) from anon, public;
revoke execute on function public.has_perm(uuid, int, uuid) from anon, public;
revoke execute on function public.has_server_perm(uuid, int, uuid) from anon, public;

grant execute on function public.create_server(text, text) to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.is_server_member(uuid, uuid) to authenticated;
grant execute on function public.has_perm(uuid, int, uuid) to authenticated;
grant execute on function public.has_server_perm(uuid, int, uuid) to authenticated;

revoke execute on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;
