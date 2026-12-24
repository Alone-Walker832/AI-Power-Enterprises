-- 0009: image buckets.
-- Buckets are public so published images load fast from the CDN by their exact URL.
-- There is no public "select" policy, so nobody can list the files. Only admins can write.
-- Allowed: JPEG, PNG, WebP, AVIF, up to 5 MB. SVG is refused because it can carry script.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select bucket, bucket, true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
from unnest(array['product-images', 'server-images', 'service-images', 'blog-images']) as bucket
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_images_admin_read on storage.objects;
create policy site_images_admin_read on storage.objects for select to authenticated
  using (bucket_id in ('product-images', 'server-images', 'service-images', 'blog-images')
    and (select private.is_admin()));
drop policy if exists site_images_admin_insert on storage.objects;
create policy site_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images', 'server-images', 'service-images', 'blog-images')
    and (select private.is_admin()));
drop policy if exists site_images_admin_update on storage.objects;
create policy site_images_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('product-images', 'server-images', 'service-images', 'blog-images')
    and (select private.is_admin()))
  with check (bucket_id in ('product-images', 'server-images', 'service-images', 'blog-images')
    and (select private.is_admin()));
drop policy if exists site_images_admin_delete on storage.objects;
create policy site_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('product-images', 'server-images', 'service-images', 'blog-images')
    and (select private.is_admin()));
