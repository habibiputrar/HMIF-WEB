# Program kerja, agenda, berita dan publikasi

## Program kerja
Daftar berdasarkan kabinet, divisi, status operasional, pencarian, tanggal; detail memuat judul, tujuan, ringkasan, sasaran, rencana jadwal, PIC publik jika disetujui, kegiatan terkait dan dokumentasi hasil. Status operasional: `draft_plan → approved → planned → ongoing → completed` atau `cancelled` dengan alasan. Workflow editorial tetap berbeda: publikasi proker rencana tidak berarti sudah disetujui/terlaksana. Rancangan PDF 2026/2027 menjadi bahan awal; ekstraksi harus menyimpan sumber dan tinjauan. Tidak memuat lampiran internal secara publik.

## Agenda dan kegiatan
List kalender/bulanan dan daftar kronologis. Tampilkan timezone Asia/Jakarta; status upcoming/ongoing/past diturunkan dari waktu terverifikasi, pembatalan eksplisit. Detail tanggal, tempat, deskripsi, jadwal, penyelenggara, kontak resmi, pendaftaran jika enabled. Jika tanggal belum final, tampilkan belum ditetapkan tanpa mengarang. Event dapat merealisasikan program atau berdiri sendiri. Registrasi hanya ketika window terbuka, kapasitas tersedia dan event published. Kuota ditangani atomik di DB.

## Berita, artikel, pengumuman dan peluang
Satu model artikel dengan `article_type`. Halaman indeks: jenis, kategori, periode, pencarian, pagination, sort terbaru. Detail: judul, tanggal terbit, author yang disetujui, cover, body, caption/kredit, related content. Rich text disanitasi; embed hanya domain allowlist dan tidak mengeksekusi HTML arbitrary. Pengumuman dapat dipin dengan masa berlaku; peluang memuat deadline bila sumber menyebutkannya dan tautan resmi. Tidak membuat lowongan/magang/beasiswa fiktif.

Publik membaca snapshot approved yang terbit. Saat editor mengubah konten yang telah terbit, snapshot lama tetap muncul sampai revisi baru dipublish. Unpublish menarik konten dari cache dan sitemap. Slug stabil; redirect bila ada perubahan yang disetujui. SEO metadata berasal dari konten yang boleh tampil, jangan memasukkan data internal.

## Acceptance
PUB-03/CMS-01: filter konsisten; tanggal akurat; draft/preview tidak masuk sitemap; artikel revisi belum terbit tidak terlihat; program rencana tidak diperlakukan selesai; event closed menolak registrasi di server; editor tidak dapat menyisipkan script atau media privat.
