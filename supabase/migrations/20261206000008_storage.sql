-- 008 Bucket Storage dan policy.
-- public-media  : hanya aset yang sudah disetujui; ditulis pipeline publish (server).
-- private-media : unggahan asli, proposal, lampiran; dibaca sesuai scope atau signed URL.
-- import-staging: roster privat; hanya identity.manage.
-- Object key: <period-id>/<unit-id|global>/<uuid>.<ext> (tanpa nama orang/NIM).
-- Kontrak: 06-integrasi/03-storage-email-dan-antispam.md

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('public-media', 'public-media', true, 8388608,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']),
  ('private-media', 'private-media', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']),
  ('import-staging', 'import-staging', false, 10485760,
    array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Folder pertama = period id, kedua = unit id atau 'global'.
create or replace function private.storage_period(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end
$$;

create or replace function private.storage_unit(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 2)::uuid
  end
$$;

grant execute on function private.storage_period(text), private.storage_unit(text)
  to anon, authenticated, service_role;

-- public-media: baca publik; tidak ada tulis dari klien.
create policy public_media_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-media');

-- private-media: unggah ke staging privat sesuai izin media.upload pada period/unit di path.
create policy private_media_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'private-media'
    and private.storage_period(name) is not null
    and private.has_permission('media.upload', private.storage_period(name), private.storage_unit(name))
  );

-- private-media: baca hanya objek yang tercatat dan boleh dilihat (pengunggah / media.approve).
create policy private_media_read on storage.objects for select to authenticated
  using (
    bucket_id = 'private-media'
    and exists (
      select 1 from public.media_assets m
      where m.bucket = 'private-media'
        and m.object_key = objects.name
        and (
          m.uploaded_by = private.current_account_id()
          or (m.period_id is not null and private.has_permission_in_period('media.approve', m.period_id))
          or private.has_permission('media.approve')
        )
    )
  );

-- import-staging: hanya identity.manage; tanpa update/delete dari klien.
create policy import_staging_read on storage.objects for select to authenticated
  using (
    bucket_id = 'import-staging'
    and (private.has_permission('identity.manage')
         or private.has_permission_in_period('identity.manage', private.active_period_id()))
  );
create policy import_staging_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'import-staging'
    and (private.has_permission('identity.manage')
         or private.has_permission_in_period('identity.manage', private.active_period_id()))
  );
