# Dashboard dan pengelolaan CMS

Dashboard merupakan workspace yang berbeda dari website publik. Sidebar dikelompokkan: Ringkasan, Organisasi, Konten dan Media, Layanan, Sistem. Menu mengikuti izin; otorisasi server tetap wajib. Header menunjukkan periode/scope aktif dan profil login; selector hanya untuk periode yang diizinkan, bukan cara memperoleh akses. Mobile drawer; tabel bisa scroll lokal atau menampilkan kolom prioritas. Ringkasan memakai query nyata, tidak ada statistik hardcode.

| Modul | Daftar/filter | Detail dan tindakan |
|---|---|---|
| Ringkasan | periode, unit, draft dan antrean sesuai grant | tugas review, aktivitas, kelengkapan data, shortcut |
| Kabinet | nama, periode, status | buat kabinet/periode, edit deskripsi, preview aktivasi, arsip, koreksi |
| Pengurus | nama, unit, jabatan, periode, kelengkapan | edit profil, foto nullable, penugasan, identitas privat hanya role khusus, import preview, export terbatas |
| Divisi/jabatan | periode, kind, urutan | CRUD unit dan posisi, penugasan, cegah penghapusan jika direferensikan |
| Akun | username, status, role, periode | provision, reset, revoke, deactivate, audit; tidak memperlihatkan password lama |
| Program/agenda | workflow dan status operasional | editor, jadwal, PIC, bukti pelaksanaan, submit/review/publish |
| Publikasi | kategori, author, state, periode | rich text aman, revision, preview, cover, SEO, approval, unpublish |
| Media | jenis, hak, visibility, periode | bulk upload, metadata, approve, crop/focal, archive; hapus orphan saja |
| Approval | antrean sesuai role | lihat diff revision, alasan revisi, approve, publish, riwayat |
| Kemitraan | status, jenis, event, PIC | review proposal privat, assign, update status, convert ke mitra publik berizin |
| Aspirasi | status, kategori, waktu yang diizinkan | gateway Sheet privat, tindak lanjut, audit; tanpa daftar di dashboard umum |
| Volunteer/registrasi | opening/event, status | review, kuota, seleksi, ekspor minimal, hasil privat |
| Surat/inventaris/kontak | state, tanggal, penugasan | proses, approve, reservasi, upload hasil, tutup |
| Pengaturan | branding, hero, kontak, tema, flags | preview, publish, validasi aset dan integrasi, kontrol rilis |
| Audit | actor, action, entity, waktu | detail redacted, read-only, ekspor terbatas |

## Pola kerja editor
Create membuka draft dengan default periode/unit dari sesi; user memilih hanya scope yang diizinkan. Edit memakai `lock_version` atau ETag; 409 jika versi berubah, tampilkan pesan dan jangan overwrite diam-diam. Preview snapshot dan diff. Submit menuju review; bila revision diminta, author membuat versi baru. Data published tidak ikut berubah sampai approve/publish lagi. Tombol hapus tidak diberikan pada objek historis atau data yang direferensikan; gunakan archive/unpublish dan alasan. Upload dilakukan sebelum attach; file belum disetujui tidak masuk publik.

## Konfigurasi dan pengaturan
Logo HMIF, favicon, foto hero desktop/mobile dan focal point, intensitas overlay, informasi kontak, section enabled, navigasi yang dibatasi route valid, FAQ, halaman profil, feature flags. Tidak menyediakan upload logo kabinet. Jangan simpan service secrets di settings yang dapat dibaca client; gunakan env server. Pengujian koneksi Sheets hanya mengirim data uji yang jelas ke sheet pengembangan, bukan aspirasi nyata. Tampilkan status teknis integrasi di portal admin saja.

## Acceptance
Masing-masing modul memiliki loading, empty, error, forbidden, success, conflict. Form dapat digunakan dengan keyboard; data tabel dipaginasi; destructive action memerlukan konfirmasi. Uji bahwa aksi UI yang disembunyikan juga ditolak API. Audit tidak menyimpan PII yang tidak diperlukan. Export identitas memerlukan izin identity.manage dan tujuan; tidak dilakukan melalui public route.
