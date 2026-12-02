begin;

-- Keep draft media private. Published images go in the public bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
 ('portfolio-images', 'portfolio-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
 ('portfolio-drafts', 'portfolio-drafts', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
 file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists portfolio_owner_media on storage.objects;
create policy portfolio_owner_media on storage.objects for all to authenticated
using (bucket_id in ('portfolio-images','portfolio-drafts') and (select portfolio_private.is_admin()))
with check (bucket_id in ('portfolio-images','portfolio-drafts') and (select portfolio_private.is_admin()));

commit;
