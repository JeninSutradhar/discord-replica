-- Phase 6b: RLS + realtime for inbox

alter table public.moderation_cases enable row level security;
alter table public.moderation_cases force row level security;
alter table public.audit_log_entries enable row level security;
alter table public.audit_log_entries force row level security;
alter table public.notification_inbox_items enable row level security;
alter table public.notification_inbox_items force row level security;
alter table public.discovery_categories enable row level security;
alter table public.server_discovery_categories enable row level security;

drop policy if exists moderation_cases_select on public.moderation_cases;
create policy moderation_cases_select on public.moderation_cases
  for select to authenticated
  using (
    public.has_server_perm(server_id, 7) -- VIEW_AUDIT_LOG
    or public.has_server_perm(server_id, 1) -- KICK
    or public.has_server_perm(server_id, 2) -- BAN
  );

drop policy if exists moderation_cases_insert on public.moderation_cases;
create policy moderation_cases_insert on public.moderation_cases
  for insert to authenticated
  with check (
    moderator_id = auth.uid()
    and (
      public.has_server_perm(server_id, 1)
      or public.has_server_perm(server_id, 2)
      or public.has_server_perm(server_id, 40)
    )
  );

drop policy if exists audit_log_select on public.audit_log_entries;
create policy audit_log_select on public.audit_log_entries
  for select to authenticated
  using (public.has_server_perm(server_id, 7));

-- INSERT via append_audit_log (security definer) only — no direct insert policy for authenticated

drop policy if exists inbox_select_own on public.notification_inbox_items;
create policy inbox_select_own on public.notification_inbox_items
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists inbox_update_own on public.notification_inbox_items;
create policy inbox_update_own on public.notification_inbox_items
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists discovery_categories_select on public.discovery_categories;
create policy discovery_categories_select on public.discovery_categories
  for select to authenticated
  using (true);

drop policy if exists discovery_categories_select_anon on public.discovery_categories;
create policy discovery_categories_select_anon on public.discovery_categories
  for select to anon
  using (true);

drop policy if exists server_discovery_categories_select on public.server_discovery_categories;
create policy server_discovery_categories_select on public.server_discovery_categories
  for select to authenticated
  using (true);

drop policy if exists server_discovery_categories_manage on public.server_discovery_categories;
create policy server_discovery_categories_manage on public.server_discovery_categories
  for all to authenticated
  using (public.has_server_perm(server_id, 5))
  with check (public.has_server_perm(server_id, 5));

grant select, insert on table public.moderation_cases to authenticated;
grant select on table public.audit_log_entries to authenticated;
grant select, update on table public.notification_inbox_items to authenticated;
grant select on table public.discovery_categories to authenticated, anon;
grant select, insert, delete on table public.server_discovery_categories to authenticated;

alter table public.notification_inbox_items replica identity full;
do $$
begin
  begin
    alter publication supabase_realtime add table public.notification_inbox_items;
  exception when duplicate_object then null;
  end;
end $$;
