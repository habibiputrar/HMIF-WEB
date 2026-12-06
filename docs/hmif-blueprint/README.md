# HMIF Universitas Andalas — Blueprint pengembangan v1.0

Dokumentasi spesifikasi terstruktur, bukan website jadi. Dibuat berdasarkan konsep yang dibahas dengan pengguna. **Tidak ada wireframe, mockup, gambar UI atau source code aplikasi dalam paket ini**; Mermaid ERD dan flowchart adalah diagram teknis. Data pribadi dan spreadsheet NIM tidak disertakan karena file asli tidak tersedia kembali untuk diperiksa dalam sesi ini. Gunakan arsip yang sudah dimiliki secara privat.

## Cara pakai
1. Mulai dari `00-produk/01-visi-dan-ruang-lingkup.md`.
2. Baca arsitektur, ERD, data dictionary, migration/RLS, dan impor.
3. Baca spesifikasi halaman publik, portal, alur bisnis, integrasi, dan pedoman UI/UX tertulis.
4. Ikuti roadmap dan test plan. Jangan menandai selesai tanpa bukti.
5. Jika menggunakan coding agent, masukkan dokumen ke `docs/hmif-blueprint/` dan minta baca README terlebih dahulu. Jangan memberi akses data privat ke repository publik.

## Ringkasan
Blueprint menjabarkan pengelolaan beberapa kabinet dan periode, pemisahan data publik dan privat, akun pengurus berbasis peran, CMS, layanan organisasi, serta pedoman desain. Data anggota dan dokumen internal harus dikelola dari sumber privat dan tidak dimasukkan ke repository publik. Desain memakai identitas logo HMIF, dokumentasi asli, tema terang/gelap, dan motion ringan. Dokumen ini masih berupa spesifikasi, bukan aplikasi yang telah berjalan.

## Daftar dokumen
- [00-produk/01-visi-dan-ruang-lingkup.md](00-produk/01-visi-dan-ruang-lingkup.md)
- [01-arsitektur/01-arsitektur-sistem.md](01-arsitektur/01-arsitektur-sistem.md)
- [01-arsitektur/02-routing-dan-navigasi.md](01-arsitektur/02-routing-dan-navigasi.md)
- [02-data/01-erd.md](02-data/01-erd.md)
- [02-data/02-data-dictionary.md](02-data/02-data-dictionary.md)
- [02-data/03-migration-dan-rls.md](02-data/03-migration-dan-rls.md)
- [03-ui-ux/01-art-direction-dan-design-system.md](03-ui-ux/01-art-direction-dan-design-system.md)
- [03-ui-ux/02-motion-dan-interaksi.md](03-ui-ux/02-motion-dan-interaksi.md)
- [04-publik/01-beranda-dan-tentang.md](04-publik/01-beranda-dan-tentang.md)
- [04-publik/02-organisasi-kabinet-dan-divisi.md](04-publik/02-organisasi-kabinet-dan-divisi.md)
- [04-publik/03-proker-agenda-dan-publikasi.md](04-publik/03-proker-agenda-dan-publikasi.md)
- [04-publik/04-galeri-dan-sumber-media.md](04-publik/04-galeri-dan-sumber-media.md)
- [04-publik/05-kerja-sama-dan-layanan.md](04-publik/05-kerja-sama-dan-layanan.md)
- [05-portal/01-auth-dan-rbac.md](05-portal/01-auth-dan-rbac.md)
- [05-portal/02-dashboard-dan-cms.md](05-portal/02-dashboard-dan-cms.md)
- [05-portal/03-alur-bisnis-dan-state-machine.md](05-portal/03-alur-bisnis-dan-state-machine.md)
- [06-integrasi/01-google-sheets-aspirasi.md](06-integrasi/01-google-sheets-aspirasi.md)
- [06-integrasi/02-api-contract.md](06-integrasi/02-api-contract.md)
- [06-integrasi/03-storage-email-dan-antispam.md](06-integrasi/03-storage-email-dan-antispam.md)
- [07-qa-operasional/01-test-plan-dan-acceptance.md](07-qa-operasional/01-test-plan-dan-acceptance.md)
- [07-qa-operasional/02-deployment-performa-dan-serah-terima.md](07-qa-operasional/02-deployment-performa-dan-serah-terima.md)
- [07-qa-operasional/03-roadmap-dan-instruksi-agent.md](07-qa-operasional/03-roadmap-dan-instruksi-agent.md)

## Batas validasi
Spesifikasi ini belum diuji terhadap repository atau schema Supabase yang berjalan; SQL snippet adalah contoh rancangan dan bukan migration siap produksi. Nama tabel, struktur permission, token desain, endpoint dan state machine merupakan usulan teknis untuk direview. Perubahan aturan PDH, kepengurusan yang belum lengkap, aset foto dan otorisasi resmi tetap perlu konfirmasi.
