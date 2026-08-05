-- Phase 5b: storage buckets, RLS, realtime for media richness

-- Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'banners',
    'banners',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'server-icons',
    'server-icons',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'attachments',
    'attachments',
    false,
    26214400,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies (drop if re-applied)
drop policy if exists avatars_select_public on storage.objects;
drop policy if exists avatars_insert_own on storage.objects;
drop policy if exists avatars_update_own on storage.objects;
drop policy if exists avatars_delete_own on storage.objects;

create policy avatars_select_public on storage.objects
  for select to public
  using (bucket_id = 'avatars');

create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy avatars_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists banners_select_public on storage.objects;
drop policy if exists banners_insert_own on storage.objects;
drop policy if exists banners_update_own on storage.objects;
drop policy if exists banners_delete_own on storage.objects;

create policy banners_select_public on storage.objects
  for select to public
  using (bucket_id = 'banners');

create policy banners_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'banners'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy banners_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'banners'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'banners'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy banners_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'banners'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- server-icons: path {userId}/... at create time (plan default)
drop policy if exists server_icons_select_public on storage.objects;
drop policy if exists server_icons_insert_own on storage.objects;
drop policy if exists server_icons_update_own on storage.objects;
drop policy if exists server_icons_delete_own on storage.objects;

create policy server_icons_select_public on storage.objects
  for select to public
  using (bucket_id = 'server-icons');

create policy server_icons_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'server-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy server_icons_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'server-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'server-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy server_icons_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'server-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- attachments: private; path {channelId}/{userId}/...
drop policy if exists attachments_select_own on storage.objects;
drop policy if exists attachments_insert_own on storage.objects;
drop policy if exists attachments_update_own on storage.objects;
drop policy if exists attachments_delete_own on storage.objects;

create policy attachments_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy attachments_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy attachments_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy attachments_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- Table RLS
alter table public.message_attachments enable row level security;
alter table public.message_attachments force row level security;
alter table public.message_reactions enable row level security;
alter table public.message_reactions force row level security;

drop policy if exists message_attachments_select on public.message_attachments;
create policy message_attachments_select on public.message_attachments
  for select to authenticated
  using (public.can_view_message(message_id));

drop policy if exists message_attachments_insert on public.message_attachments;
create policy message_attachments_insert on public.message_attachments
  for insert to authenticated
  with check (
    public.can_view_message(message_id)
    and exists (
      select 1 from public.messages m
      where m.id = message_id
        and m.author_id = auth.uid()
        and public.has_perm(m.channel_id, 11)
    )
  );

drop policy if exists message_attachments_delete on public.message_attachments;
create policy message_attachments_delete on public.message_attachments
  for delete to authenticated
  using (
    exists (
      select 1 from public.messages m
      where m.id = message_id
        and (
          m.author_id = auth.uid()
          or public.has_perm(m.channel_id, 13)
        )
    )
  );

drop policy if exists message_reactions_select on public.message_reactions;
create policy message_reactions_select on public.message_reactions
  for select to authenticated
  using (public.can_view_message(message_id));

drop policy if exists message_reactions_insert on public.message_reactions;
create policy message_reactions_insert on public.message_reactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.can_view_message(message_id)
    and exists (
      select 1 from public.messages m
      where m.id = message_id
        and m.deleted_at is null
        and public.has_perm(m.channel_id, 6)
    )
  );

drop policy if exists message_reactions_delete on public.message_reactions;
create policy message_reactions_delete on public.message_reactions
  for delete to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.messages m
      where m.id = message_id
        and public.has_perm(m.channel_id, 13)
    )
  );

-- media_objects: allow SELECT when attached to a visible message
drop policy if exists media_objects_select_via_attachment on public.media_objects;
create policy media_objects_select_via_attachment on public.media_objects
  for select to authenticated
  using (
    exists (
      select 1
      from public.message_attachments ma
      where ma.media_object_id = media_objects.id
        and public.can_view_message(ma.message_id)
    )
  );

grant select, insert, delete on table public.message_attachments to authenticated;
grant select, insert, delete on table public.message_reactions to authenticated;

-- Realtime
alter table public.message_reactions replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.message_reactions;
  exception when duplicate_object then null;
  end;
end $$;
