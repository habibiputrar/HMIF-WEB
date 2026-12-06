-- Uji schema 001–005. Jalankan: bash tests/db/run.sh
-- Semua data sintetis dan di-rollback di akhir.
begin;

create temp table _results (name text, ok boolean, detail text);

create or replace function pg_temp.expect_error(p_name text, p_sql text, p_state text default null)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    insert into _results values (p_name, false, 'tidak error');
  exception when others then
    if p_state is null or sqlstate = p_state then
      insert into _results values (p_name, true, sqlstate);
    else
      insert into _results values (p_name, false, sqlstate || ' ' || sqlerrm);
    end if;
  end;
end $$;

create or replace function pg_temp.expect_ok(p_name text, p_sql text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    insert into _results values (p_name, true, null);
  exception when others then
    insert into _results values (p_name, false, sqlstate || ' ' || sqlerrm);
  end;
end $$;

-- ---------- Keamanan default ----------
insert into _results
select 'RLS aktif di semua tabel public', count(*) = 0, string_agg(c.relname, ', ')
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

insert into _results
select 'anon tanpa akses ke tabel privat', count(*) = 0, string_agg(t, ', ')
from unnest(array[
  'person_private','accounts','role_assignments','import_rows','import_batches','identity_reviews',
  'audit_logs','partnership_applications','event_registrations','volunteer_applications','letter_requests',
  'inventory_loans','contact_messages','service_updates','aspiration_receipts','member_codes','pdh_rules',
  'approval_actions','roles','permissions','role_permissions'
]) t
where has_any_column_privilege('anon', 'public.' || t, 'select');

insert into _results
select 'anon tidak bisa baca draft_body site_pages',
  not has_column_privilege('anon', 'public.site_pages', 'draft_body', 'select'), null;

insert into _results
select 'anon tidak punya hak tulis di tabel mana pun', count(*) = 0, string_agg(table_name || ':' || privilege_type, ', ')
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT';

insert into _results
select 'person_private tidak terbaca anon',
  not has_table_privilege('anon', 'public.person_private', 'select'), null;

-- ---------- Data sintetis ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'sys-a1@test.invalid'),
  ('00000000-0000-0000-0000-0000000000a2', 'sys-a2@test.invalid');
insert into public.accounts (id, auth_user_id, username) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'superadmin@sistem.hmif'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a2', 'uji.satu@contoh.hmif');

insert into public.cabinets (id, name, slug) values ('20000000-0000-0000-0000-000000000001', 'Kabinet Uji', 'kabinet-uji');
insert into public.cabinet_periods (id, cabinet_id, label, slug) values
  ('21000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '2022/2023', 'kabinet-uji-2022-2023'),
  ('21000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '2023/2024', 'kabinet-uji-2023-2024');
insert into public.org_units (id, period_id, kind, name, slug) values
  ('22000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001', 'division', 'HRD', 'hrd'),
  ('22000000-0000-0000-0000-000000000002', '21000000-0000-0000-0000-000000000002', 'division', 'HRD', 'hrd');
insert into public.positions (id, key, label) values ('23000000-0000-0000-0000-000000000001', 'uji_staf', 'Staf Uji');
insert into public.people (id, full_name, public_slug) values
  ('24000000-0000-0000-0000-000000000001', 'Orang Uji', 'orang-uji'),
  ('24000000-0000-0000-0000-000000000002', 'Orang Uji Dua', 'orang-uji-dua');
insert into public.person_private (person_id, nim) values ('24000000-0000-0000-0000-000000000001', '0012345678');

-- ---------- ORG-01 / ORG-02 ----------
select pg_temp.expect_ok('Satu kabinet dua periode, slug unit sama per periode', 'select 1');

select pg_temp.expect_ok('Satu orang punya membership di dua periode', $q$
  insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title) values
  ('24000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','22000000-0000-0000-0000-000000000001','23000000-0000-0000-0000-000000000001','Staf'),
  ('24000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000002','22000000-0000-0000-0000-000000000002','23000000-0000-0000-0000-000000000001','Anggota')
$q$);

select pg_temp.expect_error('Membership dengan unit dari periode lain ditolak', $q$
  insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title) values
  ('24000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000001','22000000-0000-0000-0000-000000000002','23000000-0000-0000-0000-000000000001','Staf')
$q$, '23503');

select pg_temp.expect_error('NIM duplikat ditolak', $q$
  insert into public.person_private (person_id, nim) values ('24000000-0000-0000-0000-000000000002', '0012345678')
$q$, '23505');

select pg_temp.expect_ok('NIM berawalan nol tersimpan utuh sebagai text', $q$
  do $d$ begin
    if (select nim from public.person_private where person_id = '24000000-0000-0000-0000-000000000001') <> '0012345678'
    then raise exception 'NIM berubah'; end if;
  end $d$
$q$);

select pg_temp.expect_error('Slug berisi spasi/huruf besar ditolak', $q$
  insert into public.cabinets (name, slug) values ('X Y', 'X Y')
$q$, '23514');

select pg_temp.expect_error('Periode dengan tanggal mulai > selesai ditolak', $q$
  insert into public.cabinet_periods (cabinet_id, label, slug, starts_on, ends_on)
  values ('20000000-0000-0000-0000-000000000001','2030/2031','x-2030','2031-01-01','2030-01-01')
$q$, '23514');

-- ---------- AUTH ----------
select pg_temp.expect_error('Username huruf besar ditolak', $q$
  insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000a3');
  insert into public.accounts (auth_user_id, username) values ('00000000-0000-0000-0000-0000000000a3', 'Nama@Kabinet.hmif')
$q$, '23514');

select pg_temp.expect_error('Username bukan format nama@kabinet.hmif ditolak', $q$
  insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000a4');
  insert into public.accounts (auth_user_id, username) values ('00000000-0000-0000-0000-0000000000a4', 'orang@gmail.com')
$q$, '23514');


select pg_temp.expect_ok('Super Admin boleh grant global', $q$
  insert into public.role_assignments (account_id, role_id) values
  ('10000000-0000-0000-0000-000000000001',(select id from public.roles where key = 'super_admin'))
$q$);

select pg_temp.expect_error('Role non-global tanpa periode ditolak', $q$
  insert into public.role_assignments (account_id, role_id, granted_by) values
  ('10000000-0000-0000-0000-000000000002',(select id from public.roles where key = 'anggota'),'10000000-0000-0000-0000-000000000001')
$q$, '23514');

select pg_temp.expect_error('Self-grant ditolak', $q$
  insert into public.role_assignments (account_id, role_id, period_id, granted_by) values
  ('10000000-0000-0000-0000-000000000002',(select id from public.roles where key = 'anggota'),'21000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002')
$q$, '23514');

select pg_temp.expect_error('Grant unit dari periode lain ditolak', $q$
  insert into public.role_assignments (account_id, role_id, period_id, unit_id, granted_by) values
  ('10000000-0000-0000-0000-000000000002',(select id from public.roles where key = 'anggota'),'21000000-0000-0000-0000-000000000001','22000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001')
$q$, '23503');

-- ---------- CMS ----------
insert into public.content_items (id, period_id, kind, slug, author_account_id) values
  ('40000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','program','proker-uji','10000000-0000-0000-0000-000000000002');
insert into public.content_revisions (id, content_id, revision_no, title, body_payload, created_by) values
  ('41000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',1,'Proker Uji','{}','10000000-0000-0000-0000-000000000002');

select pg_temp.expect_error('Subtype article untuk konten program ditolak', $q$
  insert into public.articles (content_id, article_type) values ('40000000-0000-0000-0000-000000000001','news')
$q$, '23503');

select pg_temp.expect_ok('Subtype program untuk konten program diterima', $q$
  insert into public.programs (content_id) values ('40000000-0000-0000-0000-000000000001')
$q$);

select pg_temp.expect_error('Revisi immutable (update ditolak)', $q$
  update public.content_revisions set title = 'Diubah' where id = '41000000-0000-0000-0000-000000000001'
$q$, '23001');

select pg_temp.expect_error('Program dibatalkan tanpa alasan ditolak', $q$
  update public.programs set operational_status = 'cancelled' where content_id = '40000000-0000-0000-0000-000000000001'
$q$, '23514');

select pg_temp.expect_error('Media publik tanpa izin ditolak', $q$
  insert into public.media_assets (bucket, object_key, mime, byte_size, visibility, uploaded_by)
  values ('public-media','a/b.webp','image/webp',100,'public','10000000-0000-0000-0000-000000000002')
$q$, '23514');

select pg_temp.expect_error('Request changes tanpa alasan ditolak', $q$
  insert into public.approval_actions (content_id, revision_id, actor_id, action, from_state, to_state)
  values ('40000000-0000-0000-0000-000000000001','41000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','request_changes','submitted','changes_requested')
$q$, '23514');

-- ---------- Layanan ----------
insert into public.contact_messages (id, name, email, subject, body, consent_at, idempotency_key) values
  ('50000000-0000-0000-0000-000000000001','Pengirim','a@contoh.test','Halo','Pesan uji panjang',now(),gen_random_uuid());

select pg_temp.expect_error('Service update dengan dua target ditolak', $q$
  insert into public.service_updates (contact_message_id, letter_request_id, actor_id, from_state, to_state)
  values ('50000000-0000-0000-0000-000000000001', gen_random_uuid(), '10000000-0000-0000-0000-000000000001','received','assigned')
$q$, '23514');

select pg_temp.expect_error('Idempotency key kontak duplikat ditolak', $q$
  insert into public.contact_messages (name, email, subject, body, consent_at, idempotency_key)
  select name, email, subject, body, consent_at, idempotency_key from public.contact_messages
$q$, '23505');

-- ---------- Audit / PDH ----------
insert into public.audit_logs (id, action, entity_type, request_id) values
  ('60000000-0000-0000-0000-000000000001','account.create','account','req-uji');
select pg_temp.expect_error('Audit log tidak dapat diubah', $q$
  update public.audit_logs set action = 'account.delete' where id = '60000000-0000-0000-0000-000000000001'
$q$, '23001');
select pg_temp.expect_error('Audit log tidak dapat dihapus', $q$
  delete from public.audit_logs where id = '60000000-0000-0000-0000-000000000001'
$q$, '23001');

insert into public.pdh_rules (id, version, faculty_roman, department_roman, cohort_mapping) values
  ('70000000-0000-0000-0000-000000000001', 1, 'XV', 'III', '{}');
select pg_temp.expect_error('Kode PDH dari aturan belum disahkan ditolak', $q$
  insert into public.member_codes (person_id, rule_id, code, issued_by)
  values ('24000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001','IF.XV.III.3.5678','10000000-0000-0000-0000-000000000001')
$q$, '23514');

-- ---------- Hasil ----------
select case when ok then 'PASS' else 'FAIL' end as hasil, name, coalesce(detail, '') as detail
from _results order by ok, name;

select count(*) filter (where ok) as lulus, count(*) filter (where not ok) as gagal from _results;

rollback;
