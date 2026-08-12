-- Allow thread creation with CREATE_PUBLIC/PRIVATE_THREADS instead of requiring MANAGE_CHANNELS.
-- Guild channel creation still requires MANAGE_CHANNELS via channels_insert_manage.

drop policy if exists channels_insert_threads on public.channels;

create policy channels_insert_threads
  on public.channels for insert to authenticated
  with check (
    server_id is not null
    and parent_id is not null
    and type in ('public_thread', 'private_thread', 'news_thread')
    and (
      (type = 'private_thread' and public.has_perm(parent_id, 36)) -- CREATE_PRIVATE_THREADS
      or (type <> 'private_thread' and public.has_perm(parent_id, 35)) -- CREATE_PUBLIC_THREADS
    )
  );
