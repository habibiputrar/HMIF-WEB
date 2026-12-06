-- Uji RLS, RPC workflow, pergantian kabinet, kuota dan inventaris.
-- Setiap skenario dijalankan sebagai role anon/authenticated dengan klaim JWT sintetis.
begin;

create temp table _results (name text, ok boolean, detail text);
grant all on _results to public;

-- Jalankan p_sql sebagai p_role (+ sub JWT). p_state null = harus sukses.
create or replace function pg_temp.check_as(
  p_name text, p_role text, p_sub uuid, p_sql text, p_state text default null
) returns void language plpgsql as $$
begin
  begin
    perform set_config('request.jwt.claims',
      case when p_sub is null then json_build_object('role', p_role)::text
           else json_build_object('sub', p_sub, 'role', p_role)::text end, true);
    perform set_config('role', p_role, true);
    execute p_sql;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
    if p_state is null then
      insert into _results values (p_name, true, null);
    else
      insert into _results values (p_name, false, 'tidak error, diharapkan ' || p_state);
    end if;
  exception when others then
    if p_state is not null and sqlstate = p_state then
      insert into _results values (p_name, true, sqlstate);
    else
      insert into _results values (p_name, false, sqlstate || ' ' || sqlerrm);
    end if;
  end;
end $$;

create or replace function pg_temp.check_count(
  p_name text, p_role text, p_sub uuid, p_query text, p_expected bigint
) returns void language plpgsql as $$
begin
  perform pg_temp.check_as(p_name, p_role, p_sub, format($f$
    do $d$ declare n bigint; begin
      select count(*) into n from (%s) q;
      if n <> %s then raise exception 'jumlah %% bukan %s', n; end if;
    end $d$ $f$, p_query, p_expected, p_expected));
end $$;

-- ---------------------------------------------------------------------------
-- Fixture
-- ---------------------------------------------------------------------------
insert into auth.users (id) select ('a0000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid
from generate_series(1, 10) i;

insert into public.accounts (id, auth_user_id, username, must_change_password, status) values
  ('ac000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'admin@sistem.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'identitas@sistem.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'anggota.a@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000004', 'anggota.b@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000005', 'koor.hrd@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000006', 'sek.hrd@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000007', 'koor.adkesma@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000008', 'infomed@uji.hmif', false, 'active'),
  ('ac000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000009', 'baru@uji.hmif', true, 'active'),
  ('ac000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000010', 'nonaktif@uji.hmif', false, 'inactive');

insert into public.cabinets (id, name, slug) values ('c0000000-0000-0000-0000-000000000001', 'Kabinet Uji', 'kabinet-uji');
insert into public.cabinet_periods (id, cabinet_id, label, slug, status, published_at) values
  ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', '2025/2026', 'uji-2025-2026', 'active', now()),
  ('b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', '2026/2027', 'uji-2026-2027', 'draft', null);
insert into public.org_units (id, period_id, kind, name, slug) values
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'division', 'HRD', 'hrd'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'division', 'Infomed', 'infomed'),
  ('d0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'division', 'Adkesma', 'adkesma'),
  ('d0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 'division', 'HRD', 'hrd');

insert into public.people (id, full_name, public_slug, public_visible) values
  ('e0000000-0000-0000-0000-000000000001', 'Pengurus Publik', 'pengurus-publik', true),
  ('e0000000-0000-0000-0000-000000000002', 'Pengurus Tersembunyi', 'pengurus-tersembunyi', false);
insert into public.person_private (person_id, nim, verification_status) values
  ('e0000000-0000-0000-0000-000000000001', '2111520000', 'pddikti_matched');
insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title)
select p.id, 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
       (select id from public.positions where key = 'staf'), 'Staf'
from public.people p;

-- Grant
insert into public.role_assignments (account_id, role_id, period_id, unit_id, granted_by)
select v.acc::uuid, r.id, v.period::uuid, v.unit::uuid, nullif(v.granter, '')::uuid
from (values
  ('ac000000-0000-0000-0000-000000000001', 'super_admin', null, null, ''),
  ('ac000000-0000-0000-0000-000000000002', 'identity_officer', null, null, 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000003', 'anggota', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000004', 'anggota', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000005', 'koordinator', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000006', 'sekretaris_divisi', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000007', 'koordinator', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000003', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000008', 'infomed_publisher', 'b0000000-0000-0000-0000-000000000001', null, 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000009', 'anggota', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001'),
  ('ac000000-0000-0000-0000-000000000010', 'anggota', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001')
) v(acc, role_key, period, unit, granter)
join public.roles r on r.key = v.role_key;

-- ---------------------------------------------------------------------------
-- Publik (anon) — T05
-- ---------------------------------------------------------------------------
select pg_temp.check_as('T05 anon tidak bisa membaca person_private', 'anon', null,
  'select * from public.person_private', '42501');
select pg_temp.check_as('anon tidak bisa membaca accounts', 'anon', null,
  'select id from public.accounts', '42501');
select pg_temp.check_as('anon tidak bisa membaca draft halaman', 'anon', null,
  'select draft_body from public.site_pages', '42501');
select pg_temp.check_as('anon tidak bisa memanggil RPC konten', 'anon', null,
  $q$select public.content_create('article', 'b0000000-0000-0000-0000-000000000001', null, 'x', 'Judul', null, '{}')$q$, '42501');
select pg_temp.check_count('anon hanya melihat pengurus public_visible', 'anon', null,
  'select id, full_name, public_slug from public.people', 1);
select pg_temp.check_count('anon hanya melihat penugasan pengurus publik', 'anon', null,
  'select id from public.memberships', 1);
select pg_temp.check_count('anon tidak melihat periode draft', 'anon', null,
  'select id from public.cabinet_periods', 1);
select pg_temp.check_count('anon melihat 7 feature flag (semua nonaktif)', 'anon', null,
  'select key from public.service_flags where not enabled', 7);

-- ---------------------------------------------------------------------------
-- Identitas dan status akun — T10, T13
-- ---------------------------------------------------------------------------
select pg_temp.check_count('T13 anggota tanpa identity.manage tidak melihat NIM', 'authenticated',
  'a0000000-0000-0000-0000-000000000003', 'select nim from public.person_private', 0);
select pg_temp.check_count('Super Admin tidak otomatis melihat NIM', 'authenticated',
  'a0000000-0000-0000-0000-000000000001', 'select nim from public.person_private', 0);
select pg_temp.check_count('Petugas identitas melihat NIM', 'authenticated',
  'a0000000-0000-0000-0000-000000000002', 'select nim from public.person_private', 1);
select pg_temp.check_count('Anggota hanya melihat akun sendiri', 'authenticated',
  'a0000000-0000-0000-0000-000000000003', 'select id from public.accounts', 1);
select pg_temp.check_as('Akun wajib ganti password tidak bisa membuat konten', 'authenticated',
  'a0000000-0000-0000-0000-000000000009',
  $q$select public.content_create('article', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'x-baru', 'Judul', null, '{}')$q$, 'HM401');
select pg_temp.check_as('T10 akun nonaktif ditolak', 'authenticated',
  'a0000000-0000-0000-0000-000000000010',
  $q$select public.content_create('article', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'x-nonaktif', 'Judul', null, '{}')$q$, 'HM401');
select pg_temp.check_as('Anggota tidak bisa insert penugasan langsung', 'authenticated',
  'a0000000-0000-0000-0000-000000000003',
  $q$insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title)
     values ('e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001',
             'd0000000-0000-0000-0000-000000000002', (select id from public.positions where key = 'staf'), 'Staf')$q$, '42501');

-- ---------------------------------------------------------------------------
-- Alur publikasi — T11, T12, T14, T15, T16
-- ---------------------------------------------------------------------------
select pg_temp.check_as('Anggota HRD membuat draft berita', 'authenticated', 'a0000000-0000-0000-0000-000000000003',
  $q$select public.content_create('article', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001',
     'berita-uji', 'Berita Uji', 'Ringkasan', '{"blocks": []}', '{"article_type": "news"}')$q$);

select pg_temp.check_count('anon tidak melihat draft', 'anon', null,
  $q$select id from public.content_items where slug = 'berita-uji'$q$, 0);
select pg_temp.check_count('Koordinator divisi lain tidak melihat draft HRD', 'authenticated',
  'a0000000-0000-0000-0000-000000000007', $q$select id from public.content_items where slug = 'berita-uji'$q$, 0);

do $$
declare
  v_id uuid := (select id from public.content_items where slug = 'berita-uji');
  v_rev uuid := (select current_revision_id from public.content_items where slug = 'berita-uji');
  t text;
begin
  t := format('select public.content_save_revision(%L, 0, %L, null, %L)', v_id, 'Dibajak', '{}');
  perform pg_temp.check_as('T11 anggota lain tidak bisa mengedit draft orang lain', 'authenticated',
    'a0000000-0000-0000-0000-000000000004', t, 'HM403');

  t := format('select public.content_transition(%L, %L, %L, %s)', v_id, 'publish', v_rev, 0);
  perform pg_temp.check_as('Infomed tidak bisa publish draft yang belum direview', 'authenticated',
    'a0000000-0000-0000-0000-000000000008', t, 'HM403');

  perform pg_temp.check_as('Penulis submit draft', 'authenticated', 'a0000000-0000-0000-0000-000000000003',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'submit', v_rev, 0));

  perform pg_temp.check_as('Penulis tidak bisa mengecek kontennya sendiri', 'authenticated',
    'a0000000-0000-0000-0000-000000000003',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'check', v_rev, 1), 'HM403');

  perform pg_temp.check_as('Sekretaris HRD mengecek', 'authenticated', 'a0000000-0000-0000-0000-000000000006',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'check', v_rev, 1));

  perform pg_temp.check_as('T12 koordinator lintas divisi tidak bisa approve', 'authenticated',
    'a0000000-0000-0000-0000-000000000007',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'approve_unit', v_rev, 2), 'HM403');

  perform pg_temp.check_as('Request changes tanpa alasan ditolak', 'authenticated',
    'a0000000-0000-0000-0000-000000000005',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'request_changes', v_rev, 2), 'HM422');

  perform pg_temp.check_as('Koordinator HRD approve', 'authenticated', 'a0000000-0000-0000-0000-000000000005',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'approve_unit', v_rev, 2));

  perform pg_temp.check_as('Infomed publish', 'authenticated', 'a0000000-0000-0000-0000-000000000008',
    format('select public.content_transition(%L, %L, %L, %s)', v_id, 'publish', v_rev, 3));
end $$;

select pg_temp.check_count('anon melihat berita terbit', 'anon', null,
  $q$select r.title from public.content_items c join public.content_revisions r on r.id = c.published_revision_id
     where c.slug = 'berita-uji' and r.title = 'Berita Uji'$q$, 1);

do $$
declare
  v_id uuid := (select id from public.content_items where slug = 'berita-uji');
begin
  perform pg_temp.check_as('Penulis membuat revisi atas konten terbit', 'authenticated',
    'a0000000-0000-0000-0000-000000000003',
    format('select public.content_save_revision(%L, 4, %L, null, %L)', v_id, 'Berita Revisi', '{}'));
  perform pg_temp.check_as('T16 simpan dengan versi lama ditolak (409)', 'authenticated',
    'a0000000-0000-0000-0000-000000000003',
    format('select public.content_save_revision(%L, 4, %L, null, %L)', v_id, 'Tabrakan', '{}'), 'HM409');
end $$;

select pg_temp.check_count('T15 publik tetap melihat snapshot lama sebelum revisi dipublish', 'anon', null,
  $q$select r.title from public.content_items c join public.content_revisions r on r.id = c.published_revision_id
     where c.slug = 'berita-uji' and r.title = 'Berita Uji'$q$, 1);
select pg_temp.check_count('anon tidak melihat revisi draft', 'anon', null,
  $q$select id from public.content_revisions where title = 'Berita Revisi'$q$, 0);

insert into _results
select 'T14 approval tercatat (submit, check, approve, publish)', count(*) = 4, count(*)::text
from public.approval_actions a join public.content_items c on c.id = a.content_id where c.slug = 'berita-uji';
insert into _results
select 'T14 audit tercatat untuk setiap aksi', count(*) >= 6, count(*)::text
from public.audit_logs where entity_type = 'content_item';

-- ---------------------------------------------------------------------------
-- Pergantian kabinet — T01 + grant lama
-- ---------------------------------------------------------------------------
select pg_temp.check_as('Anggota tidak bisa mengaktifkan periode', 'authenticated',
  'a0000000-0000-0000-0000-000000000003',
  $q$select public.activate_period('b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Serah terima uji')$q$, 'HM403');
select pg_temp.check_as('T01 aktivasi dengan periode aktif usang ditolak (409)', 'authenticated',
  'a0000000-0000-0000-0000-000000000001',
  $q$select public.activate_period('b0000000-0000-0000-0000-000000000002', null, 'Serah terima uji')$q$, 'HM409');
select pg_temp.check_as('Admin mengaktifkan periode baru', 'authenticated',
  'a0000000-0000-0000-0000-000000000001',
  $q$select public.activate_period('b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Serah terima uji')$q$);

insert into _results
select 'T01 tepat satu periode aktif, periode lama diarsipkan',
  count(*) filter (where status = 'active') = 1
  and bool_or(id = 'b0000000-0000-0000-0000-000000000001' and status = 'archived'), null
from public.cabinet_periods;
insert into _results
select 'Grant periode lama dicabut saat serah terima', count(*) = 0, count(*)::text
from public.role_assignments where period_id = 'b0000000-0000-0000-0000-000000000001' and revoked_at is null;

select pg_temp.check_as('Role lama ditolak setelah pergantian kabinet', 'authenticated',
  'a0000000-0000-0000-0000-000000000003',
  $q$select public.content_create('article', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'x-lama', 'Judul', null, '{}')$q$, 'HM403');
select pg_temp.check_as('Dua periode aktif ditolak database', 'postgres', null,
  $q$update public.cabinet_periods set status = 'active' where id = 'b0000000-0000-0000-0000-000000000001'$q$, '23505');
select pg_temp.check_as('Periode arsip menolak penugasan baru', 'postgres', null,
  $q$insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title)
     values ('e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001',
             'd0000000-0000-0000-0000-000000000002', (select id from public.positions where key = 'staf'), 'Staf')$q$, '23001');
select pg_temp.check_count('Arsip tetap terlihat publik setelah pergantian', 'anon', null,
  $q$select id from public.content_items where slug = 'berita-uji'$q$, 1);
select pg_temp.check_count('Dua periode (aktif + arsip) terlihat publik', 'anon', null,
  'select id from public.cabinet_periods', 2);

-- ---------------------------------------------------------------------------
-- Kuota registrasi kegiatan (T24) dan inventaris (T25)
-- ---------------------------------------------------------------------------
insert into public.content_items (id, period_id, kind, slug, author_account_id)
values ('f0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'event', 'kegiatan-uji',
        'ac000000-0000-0000-0000-000000000003');
insert into public.content_revisions (id, content_id, revision_no, title, body_payload, created_by)
values ('f1000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 1, 'Kegiatan Uji', '{}',
        'ac000000-0000-0000-0000-000000000003');
update public.content_items set current_revision_id = 'f1000000-0000-0000-0000-000000000001',
  published_revision_id = 'f1000000-0000-0000-0000-000000000001', published_at = now(), workflow_state = 'published'
where id = 'f0000000-0000-0000-0000-000000000001';
insert into public.events (content_id, start_at, end_at, registration_open_at, registration_close_at, capacity, registration_enabled)
values ('f0000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 3 hours',
        now() - interval '1 hour', now() + interval '1 day', 1, true);

select pg_temp.check_as('Pendaftar pertama diterima', 'service_role', null,
  $q$insert into public.event_registrations (event_id, applicant_name, contact, receipt_hash, idempotency_key, consent_at)
     values ('f0000000-0000-0000-0000-000000000001', 'Peserta Satu', 'satu@contoh.test', 'h1', gen_random_uuid(), now())$q$);
select pg_temp.check_as('Pendaftar kedua masuk', 'service_role', null,
  $q$insert into public.event_registrations (event_id, applicant_name, contact, receipt_hash, idempotency_key, consent_at)
     values ('f0000000-0000-0000-0000-000000000001', 'Peserta Dua', 'dua@contoh.test', 'h2', gen_random_uuid(), now())$q$);
insert into _results
select 'T24 kapasitas 1: satu confirmed, satu waitlisted',
  count(*) filter (where state = 'confirmed') = 1 and count(*) filter (where state = 'waitlisted') = 1, null
from public.event_registrations where event_id = 'f0000000-0000-0000-0000-000000000001';

update public.events set registration_close_at = now() - interval '1 minute', registration_open_at = now() - interval '2 hours'
where content_id = 'f0000000-0000-0000-0000-000000000001';
select pg_temp.check_as('Pendaftaran setelah ditutup ditolak server', 'service_role', null,
  $q$insert into public.event_registrations (event_id, applicant_name, contact, receipt_hash, idempotency_key, consent_at)
     values ('f0000000-0000-0000-0000-000000000001', 'Peserta Telat', 'telat@contoh.test', 'h3', gen_random_uuid(), now())$q$, 'HM409');

insert into public.inventory_items (id, name, asset_tag, quantity_total)
values ('f2000000-0000-0000-0000-000000000001', 'Proyektor', 'INV-UJI-1', 2);
insert into public.inventory_loans (period_id, item_id, borrower_name, contact, quantity, start_at, end_at, state,
  receipt_hash, idempotency_key, consent_at)
values ('b0000000-0000-0000-0000-000000000002', 'f2000000-0000-0000-0000-000000000001', 'Peminjam A', 'a@contoh.test', 2,
  '2027-01-10 10:00+07', '2027-01-10 12:00+07', 'approved', 'h', gen_random_uuid(), now());
select pg_temp.check_as('T25 peminjaman tumpang tindih melebihi stok ditolak', 'service_role', null,
  $q$insert into public.inventory_loans (period_id, item_id, borrower_name, contact, quantity, start_at, end_at, state,
       receipt_hash, idempotency_key, consent_at)
     values ('b0000000-0000-0000-0000-000000000002', 'f2000000-0000-0000-0000-000000000001', 'Peminjam B', 'b@contoh.test', 1,
       '2027-01-10 11:00+07', '2027-01-10 13:00+07', 'approved', 'h', gen_random_uuid(), now())$q$, 'HM409');
select pg_temp.check_as('Peminjaman di jam berikutnya diterima', 'service_role', null,
  $q$insert into public.inventory_loans (period_id, item_id, borrower_name, contact, quantity, start_at, end_at, state,
       receipt_hash, idempotency_key, consent_at)
     values ('b0000000-0000-0000-0000-000000000002', 'f2000000-0000-0000-0000-000000000001', 'Peminjam C', 'c@contoh.test', 2,
       '2027-01-10 12:00+07', '2027-01-10 14:00+07', 'approved', 'h', gen_random_uuid(), now())$q$);
select pg_temp.check_as('Data peminjam tidak terbaca anon', 'anon', null,
  'select borrower_name from public.inventory_loans', '42501');
select pg_temp.check_count('Katalog inventaris tersembunyi saat flag mati', 'anon', null,
  'select id from public.inventory_items', 0);

-- ---------------------------------------------------------------------------
-- Storage — T18
-- ---------------------------------------------------------------------------
insert into storage.objects (bucket_id, name) values
  ('private-media', 'b0000000-0000-0000-0000-000000000002/global/rahasia.pdf'),
  ('public-media', 'b0000000-0000-0000-0000-000000000002/global/publik.webp');
select pg_temp.check_count('T18 anon tidak melihat objek private-media', 'anon', null,
  $q$select id from storage.objects where bucket_id = 'private-media'$q$, 0);
select pg_temp.check_count('anon melihat objek public-media', 'anon', null,
  $q$select id from storage.objects where bucket_id = 'public-media'$q$, 1);
select pg_temp.check_count('Anggota tanpa catatan media tidak melihat objek privat', 'authenticated',
  'a0000000-0000-0000-0000-000000000004', $q$select id from storage.objects where bucket_id = 'private-media'$q$, 0);

-- ---------------------------------------------------------------------------
select case when ok then 'PASS' else 'FAIL' end as hasil, name, coalesce(detail, '') as detail
from _results order by ok, name;
select count(*) filter (where ok) as lulus, count(*) filter (where not ok) as gagal from _results;

rollback;
