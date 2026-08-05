-- Phase 4c: RLS + realtime for social / DMs / presence

alter table public.friendships enable row level security;
alter table public.user_blocks enable row level security;
alter table public.user_notes enable row level security;
alter table public.dm_channels enable row level security;
alter table public.dm_participants enable row level security;
alter table public.dm_messages enable row level security;
alter table public.dm_read_states enable row level security;
alter table public.dm_channel_pairs enable row level security;
alter table public.presence_snapshots enable row level security;

-- friendships
drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships
  for select to authenticated
  using (auth.uid() in (user_a, user_b));

drop policy if exists friendships_insert on public.friendships;
create policy friendships_insert on public.friendships
  for insert to authenticated
  with check (
    requested_by = auth.uid()
    and auth.uid() in (user_a, user_b)
    and not public.is_blocked_either(user_a, user_b)
  );

drop policy if exists friendships_update on public.friendships;
create policy friendships_update on public.friendships
  for update to authenticated
  using (auth.uid() in (user_a, user_b))
  with check (auth.uid() in (user_a, user_b));

drop policy if exists friendships_delete on public.friendships;
create policy friendships_delete on public.friendships
  for delete to authenticated
  using (auth.uid() in (user_a, user_b));

-- user_blocks
drop policy if exists user_blocks_select on public.user_blocks;
create policy user_blocks_select on public.user_blocks
  for select to authenticated
  using (blocker_id = auth.uid() or blocked_id = auth.uid());

drop policy if exists user_blocks_insert on public.user_blocks;
create policy user_blocks_insert on public.user_blocks
  for insert to authenticated
  with check (blocker_id = auth.uid());

drop policy if exists user_blocks_delete on public.user_blocks;
create policy user_blocks_delete on public.user_blocks
  for delete to authenticated
  using (blocker_id = auth.uid());

-- user_notes
drop policy if exists user_notes_all on public.user_notes;
create policy user_notes_all on public.user_notes
  for all to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

-- dm_channels
drop policy if exists dm_channels_select on public.dm_channels;
create policy dm_channels_select on public.dm_channels
  for select to authenticated
  using (public.is_dm_participant(id, auth.uid()));

drop policy if exists dm_channels_update on public.dm_channels;
create policy dm_channels_update on public.dm_channels
  for update to authenticated
  using (public.is_dm_participant(id, auth.uid()))
  with check (public.is_dm_participant(id, auth.uid()));

-- participants: select if participant; update own hidden/nick
drop policy if exists dm_participants_select on public.dm_participants;
create policy dm_participants_select on public.dm_participants
  for select to authenticated
  using (public.is_dm_participant(dm_channel_id, auth.uid()));

drop policy if exists dm_participants_update on public.dm_participants;
create policy dm_participants_update on public.dm_participants
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- dm_messages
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

-- dm_read_states
drop policy if exists dm_read_states_all on public.dm_read_states;
create policy dm_read_states_all on public.dm_read_states
  for all to authenticated
  using (user_id = auth.uid() and public.is_dm_participant(dm_channel_id, auth.uid()))
  with check (user_id = auth.uid() and public.is_dm_participant(dm_channel_id, auth.uid()));

-- dm_channel_pairs: participants of the DM can read
drop policy if exists dm_channel_pairs_select on public.dm_channel_pairs;
create policy dm_channel_pairs_select on public.dm_channel_pairs
  for select to authenticated
  using (auth.uid() in (user_a, user_b));

-- presence_snapshots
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

drop policy if exists presence_snapshots_upsert on public.presence_snapshots;
create policy presence_snapshots_insert on public.presence_snapshots
  for insert to authenticated
  with check (user_id = auth.uid());

create policy presence_snapshots_update on public.presence_snapshots
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Realtime
alter table public.dm_messages replica identity full;
alter table public.friendships replica identity full;
alter table public.presence_snapshots replica identity full;
alter table public.dm_read_states replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.dm_messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.friendships;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.presence_snapshots;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.dm_read_states;
  exception when duplicate_object then null;
  end;
end $$;
