-- Allow anon to list discoverable servers (invite-only join still enforced separately).
drop policy if exists servers_select_discoverable_anon on public.servers;
create policy servers_select_discoverable_anon
  on public.servers for select to anon
  using (deleted_at is null and is_discoverable = true);

grant select on table public.discovery_categories to anon, authenticated;
grant select on table public.server_discovery_categories to anon, authenticated;
