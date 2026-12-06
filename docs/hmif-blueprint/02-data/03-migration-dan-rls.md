# Rencana migration SQL, RLS dan seed

Ini kontrak implementasi, bukan file SQL produksi yang sudah dijalankan. Agent wajib menghasilkan SQL aktual dari dictionary, memeriksa schema existing, dan menjalankan migration pada database lokal/staging. Jangan menerapkan snippet terpisah langsung ke produksi.

| Urutan | File contoh | Cakupan |
|---|---|---|
| 001 | `..._organization.sql` | cabinets, periods, units, positions, people, private identity, memberships |
| 002 | `..._auth_rbac.sql` | accounts, roles, grants, helper permission, auth FK |
| 003 | `..._content.sql` | CMS, snapshot, subtype, category, media metadata |
| 004 | `..._services.sql` | layanan, partnership, ticket metadata |
| 005 | `..._config_audit_import.sql` | settings, flags, audit, import, PDH, review |
| 006 | `..._constraints_indexes.sql` | FK tambahan setelah tabel dibuat, index, checks |
| 007 | `..._rls_public_api.sql` | RLS, grants, public projection/RPC |
| 008 | `..._storage.sql` | bucket, policy upload/download/publish |
| 009 | `..._workflow_rpc.sql` | publish, approval, activate period, reservasi |

Gunakan timestamp nama migration yang valid dan unik (CLI). Perhatikan siklus FK people-media, content-revision, identity-review-import: buat kolom dahulu dan tambahkan FK pada tahap 006. Seed hanya roles, permissions, feature flag default disabled untuk layanan belum disahkan, dan konfigurasi awal aman. Data pengurus melalui import privat, bukan seed publik.

## Contoh constraint (SQL rancangan)
```sql
create unique index only_one_active_period
  on public.cabinet_periods ((1)) where status = 'active';

alter table public.org_units
  add constraint unit_id_period_unique unique (id, period_id);
alter table public.memberships
  add constraint membership_unit_period_fk
  foreign key (unit_id, period_id)
  references public.org_units(id, period_id);
```
Tambahkan `CHECK` untuk tanggal, status, FK scope role/unit dan target service update. Unique NIM hanya pada tabel privat setelah konflik ditangani. Aktifkan periode dengan transaksi dan lock pada konfigurasi organisasi: archive periode aktif lama, set baru active, revoke grants sesuai keputusan serah terima, audit, commit. Jika gagal, rollback seluruhnya. Hindari urutan dua update dari browser.

## Matriks RLS
| Entitas | Anon | Pengurus aktif | Admin/petugas khusus |
|---|---|---|---|
| Public projection people/period/content | published only | sama untuk publik | edit via izin |
| person_private, import_rows | deny | deny default | identity.manage scoped |
| content draft/revisions | deny | read/write sesuai author/scope/state | review/publish scoped |
| accounts, role_assignments | deny | profil diri terbatas | accounts.manage, bukan self-grant |
| service tables | deny | deny default | permission khusus per layanan |
| audit_logs | deny | deny default | audit.read; insert via server terpercaya |
| storage private | deny | hanya authorized object | sesuai scope |

Enable RLS pada semua tabel exposed schema; cabut grants yang tidak diperlukan. Pisahkan public DTO (nama, slug, jabatan, foto, periode) dari data privat. PostgreSQL view harus benar-benar tidak melewati RLS secara tak sengaja; gunakan security_invoker jika sesuai versi atau fungsi terkontrol yang hanya mengeluarkan kolom terpublikasi dengan grants minimal. Jangan menggunakan view owner-bypass untuk mengekspos person_private.

`has_permission(permission, period, unit)` memeriksa `auth.uid()` terhadap akun active, status periode, grant aktif, role permission, scope dan `must_change_password`. Jangan percaya role dalam payload browser. Helper `SECURITY DEFINER` bila diperlukan harus punya `search_path` eksplisit aman, nama tabel fully qualified, owner khusus, revoke execute dari public dan grant seperlunya. Uji recursion policy. Service role melewati RLS: hanya digunakan untuk operasi server terisolasi (mis. create auth account) dengan otorisasi eksplisit, bukan seluruh query portal.

## Workflow migration
1. Audit schema yang sudah ada dan backup. `supabase start`, `supabase db reset` hanya untuk database lokal disposable setelah memastikan target; tidak pernah reset remote tanpa izin.
2. Generate migration, jalankan lokal, seed, test constraints/RLS dengan role anon dan beberapa authenticated user.
3. Review diff schema, uji staging dan restore. Terapkan migration remote secara terkontrol (`supabase db push` setelah target dikonfirmasi).
4. Regenerate types dari schema, uji build dan smoke test, lalu deploy aplikasi. Backward-compatible changes lebih dulu; jangan drop kolom sebelum semua pemakai berpindah.
5. Simpan prosedur rollback data/forward fix dan bukti migration version. Jangan mengklaim selesai tanpa output eksekusi.
