-- Fix: RLS must call public.* SECURITY DEFINER wrappers (authenticated has no USAGE on schema app)

drop policy if exists friendships_insert on public.friendships;
create policy friendships_insert on public.friendships
  for insert to authenticated
  with check (
    requested_by = auth.uid()
    and auth.uid() in (user_a, user_b)
    and not public.is_blocked_either(user_a, user_b)
  );

drop policy if exists dm_channels_select on public.dm_channels;
create policy dm_channels_select on public.dm_channels
  for select to authenticated
  using (public.is_dm_participant(id, auth.uid()));

drop policy if exists dm_channels_update on public.dm_channels;
create policy dm_channels_update on public.dm_channels
  for update to authenticated
  using (public.is_dm_participant(id, auth.uid()))
  with check (public.is_dm_participant(id, auth.uid()));

drop policy if exists dm_participants_select on public.dm_participants;
create policy dm_participants_select on public.dm_participants
  for select to authenticated
  using (public.is_dm_participant(dm_channel_id, auth.uid()));

drop policy if exists dm_messages_select on public.dm_messages;
create policy dm_messages_select on public.dm_messages
  for select to authenticated
  using (
    public.is_dm_participant(dm_channel_id, auth.uid())
    and deleted_at is null
  );

drop policy if exists dm_messages_insert on public.dm_messages;
create policy dm_messages_insert on public.dm_messages
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_dm_participant(dm_channel_id, auth.uid())
  );

drop policy if exists dm_messages_update on public.dm_messages;
create policy dm_messages_update on public.dm_messages
  for update to authenticated
  using (
    author_id = auth.uid()
    and public.is_dm_participant(dm_channel_id, auth.uid())
  )
  with check (
    author_id = auth.uid()
    and public.is_dm_participant(dm_channel_id, auth.uid())
  );

drop policy if exists dm_read_states_all on public.dm_read_states;
create policy dm_read_states_all on public.dm_read_states
  for all to authenticated
  using (user_id = auth.uid() and public.is_dm_participant(dm_channel_id, auth.uid()))
  with check (user_id = auth.uid() and public.is_dm_participant(dm_channel_id, auth.uid()));

drop policy if exists presence_snapshots_select on public.presence_snapshots;
create policy presence_snapshots_select on public.presence_snapshots
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.friends_with(auth.uid(), user_id)
    or exists (
      select 1
      from public.server_members a
      join public.server_members b on a.server_id = b.server_id
      where a.user_id = auth.uid() and b.user_id = presence_snapshots.user_id
    )
  );
