-- 010 Data referensi yang dibutuhkan di semua environment (bukan data pengurus).
-- Disimpan sebagai migration agar ikut `supabase db push` ke staging/produksi.
-- Matriks role adalah usulan blueprint; mandat final ditetapkan HMIF.
-- Kontrak: 05-portal/01-auth-dan-rbac.md

insert into public.permissions (key, description) values
  ('organization.manage', 'Kelola kabinet, periode, unit, jabatan dan penugasan'),
  ('identity.manage', 'Kelola identitas privat (NIM), impor roster dan review identitas'),
  ('accounts.manage', 'Buat, reset, nonaktifkan akun dan kelola grant'),
  ('roles.manage', 'Kelola definisi role dan permission'),
  ('content.create', 'Membuat draft konten pada scope'),
  ('content.edit_own', 'Mengubah draft milik sendiri'),
  ('content.edit_unit', 'Mengubah konten dalam unit/periode'),
  ('content.check', 'Memeriksa kelengkapan konten (sekretaris)'),
  ('content.approve_unit', 'Menyetujui konten tingkat unit (koordinator)'),
  ('content.publish', 'Menerbitkan dan menarik konten (Infomed)'),
  ('content.correct_archive', 'Koreksi administratif data periode arsip'),
  ('media.upload', 'Mengunggah media ke staging privat'),
  ('media.approve', 'Menyetujui hak dan visibilitas media'),
  ('partnership.manage', 'Mengelola pengajuan dan data kemitraan'),
  ('aspiration.manage', 'Mengelola aspirasi melalui gateway Sheet'),
  ('volunteer.manage', 'Mengelola lowongan dan pendaftar volunteer'),
  ('registration.manage', 'Mengelola pendaftar kegiatan'),
  ('letter.manage', 'Memproses pengajuan surat'),
  ('inventory.manage', 'Mengelola inventaris dan peminjaman'),
  ('contact.manage', 'Menangani pesan kontak'),
  ('settings.manage', 'Mengelola branding, beranda, halaman, FAQ dan feature flag'),
  ('audit.read', 'Membaca audit log yang sudah diredaksi')
on conflict (key) do update set description = excluded.description;

insert into public.roles (key, name, allow_global) values
  ('super_admin', 'Super Admin', true),
  ('identity_officer', 'Petugas Identitas', true),
  ('kahim', 'Ketua/Wakil Ketua Himpunan', false),
  ('sekretaris_umum', 'Sekretaris Umum', false),
  ('bendahara_umum', 'Bendahara Umum', false),
  ('koordinator', 'Koordinator Divisi', false),
  ('sekretaris_divisi', 'Sekretaris Divisi', false),
  ('anggota', 'Anggota/Staf', false),
  ('infomed_publisher', 'Publisher Infomed', false),
  ('dpp', 'Dewan Penasihat Pengurus', false),
  ('petugas_aspirasi', 'Petugas Aspirasi', false),
  ('petugas_kemitraan', 'Petugas Kemitraan', false),
  ('petugas_volunteer', 'Petugas Volunteer', false),
  ('petugas_registrasi', 'Petugas Registrasi Kegiatan', false),
  ('petugas_surat', 'Petugas Surat', false),
  ('petugas_inventaris', 'Petugas Inventaris', false),
  ('petugas_kontak', 'Petugas Kontak', false)
on conflict (key) do update set name = excluded.name, allow_global = excluded.allow_global;

-- Super Admin sengaja TIDAK mendapat identity.manage, aspiration.manage atau
-- izin layanan lain secara otomatis; izin itu diberikan lewat role terpisah.
with matrix (role_key, permission_key) as (
  values
    ('super_admin', 'organization.manage'), ('super_admin', 'accounts.manage'),
    ('super_admin', 'roles.manage'), ('super_admin', 'settings.manage'),
    ('super_admin', 'audit.read'), ('super_admin', 'content.correct_archive'),
    ('identity_officer', 'identity.manage'),
    ('kahim', 'content.create'), ('kahim', 'content.edit_own'),
    ('sekretaris_umum', 'content.create'), ('sekretaris_umum', 'content.edit_own'),
    ('sekretaris_umum', 'content.edit_unit'), ('sekretaris_umum', 'content.check'),
    ('bendahara_umum', 'content.create'), ('bendahara_umum', 'content.edit_own'),
    ('koordinator', 'content.create'), ('koordinator', 'content.edit_own'),
    ('koordinator', 'content.edit_unit'), ('koordinator', 'content.approve_unit'),
    ('koordinator', 'media.upload'),
    ('sekretaris_divisi', 'content.create'), ('sekretaris_divisi', 'content.edit_own'),
    ('sekretaris_divisi', 'content.edit_unit'), ('sekretaris_divisi', 'content.check'),
    ('sekretaris_divisi', 'media.upload'),
    ('anggota', 'content.create'), ('anggota', 'content.edit_own'), ('anggota', 'media.upload'),
    ('infomed_publisher', 'content.publish'), ('infomed_publisher', 'content.edit_unit'),
    ('infomed_publisher', 'media.upload'), ('infomed_publisher', 'media.approve'),
    ('petugas_aspirasi', 'aspiration.manage'),
    ('petugas_kemitraan', 'partnership.manage'),
    ('petugas_volunteer', 'volunteer.manage'),
    ('petugas_registrasi', 'registration.manage'),
    ('petugas_surat', 'letter.manage'),
    ('petugas_inventaris', 'inventory.manage'),
    ('petugas_kontak', 'contact.manage')
)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from matrix m
join public.roles r on r.key = m.role_key
join public.permissions p on p.key = m.permission_key
on conflict do nothing;

-- Jabatan kanonik. Label asli sumber tetap di memberships.historical_title.
insert into public.positions (key, label, display_rank) values
  ('ketua_himpunan', 'Ketua Himpunan', 10),
  ('wakil_ketua_himpunan', 'Wakil Ketua Himpunan', 20),
  ('sekretaris_umum', 'Sekretaris Umum', 30),
  ('bendahara_umum', 'Bendahara Umum', 40),
  ('ketua_dpp', 'Ketua/Koordinator DPP', 50),
  ('wakil_ketua_dpp', 'Wakil Koordinator DPP', 55),
  ('anggota_dpp', 'Anggota/Staf DPP', 60),
  ('koordinator', 'Koordinator/Ketua Divisi', 70),
  ('sekretaris_bendahara', 'Sekretaris Bendahara', 80),
  ('sekretaris', 'Sekretaris Divisi', 82),
  ('bendahara', 'Bendahara Divisi', 84),
  ('staf', 'Staf/Anggota', 90)
on conflict (key) do update set label = excluded.label, display_rank = excluded.display_rank;

-- Semua layanan mati sampai disahkan organisasi.
insert into public.service_flags (key, enabled, reason) values
  ('aspirasi', false, 'Menunggu persetujuan organisasi'),
  ('kerja_sama', false, 'Menunggu persetujuan organisasi'),
  ('volunteer', false, 'Menunggu persetujuan organisasi'),
  ('registrasi_kegiatan', false, 'Menunggu persetujuan organisasi'),
  ('surat', false, 'Menunggu persetujuan organisasi'),
  ('inventaris', false, 'Menunggu persetujuan organisasi'),
  ('kontak', false, 'Menunggu persetujuan organisasi')
on conflict (key) do nothing;

insert into public.site_settings (singleton_key) values ('site') on conflict (singleton_key) do nothing;
