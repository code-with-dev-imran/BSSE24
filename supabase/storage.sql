-- L23: Supabase Storage for profile pictures.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> Run.

-- A bucket is a top level folder for files. This one is private, so the
-- app reads a picture through a signed link that expires.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

-- Each user keeps files in a folder named after their user id:
--   photos/<user id>/profile.jpeg
-- so a user can only touch their own folder.

create policy "Users can see their own photo"
on storage.objects for select to authenticated
using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can upload their own photo"
on storage.objects for insert to authenticated
with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can replace their own photo"
on storage.objects for update to authenticated
using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
