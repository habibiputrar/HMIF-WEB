# Peta route dan navigasi

Navbar: Beranda; Organisasi (Tentang, Kepengurusan, Arsip Kabinet, Divisi); Aktivitas (Program Kerja, Agenda, Berita, Galeri); Layanan (Aspirasi, Volunteer, Surat, Inventaris, Peluang); Kerja Sama; Kontak. Portal Pengurus sebagai CTA kecil. Tema dan pencarian sebagai utilitas. Pada layar sempit gunakan drawer dengan accordion dan fokus terperangkap; bukan horizontal scroll menu. Menu yang belum disahkan atau nonaktif tidak ditampilkan.

| Route publik | Fungsi | Data utama |
|---|---|---|
| `/` | Beranda | site_settings, active period, published content |
| `/tentang` | Profil, sejarah, visi misi, filosofi logo | site_pages, media |
| `/organisasi` | Pengurus aktif | periods, memberships, units |
| `/kabinet` | Arsip kabinet | cabinets, periods |
| `/kabinet/[cabinet]/[period]` | Arsip satu periode | memberships, units, published content |
| `/pengurus/[slug]` | Profil dan riwayat publik | people public projection |
| `/divisi/[period]/[slug]` | Detail unit dalam periode | org_units, memberships, content |
| `/program-kerja` dan `/program-kerja/[slug]` | Proker | content_items, programs |
| `/agenda` dan `/agenda/[slug]` | Agenda dan detail kegiatan | events |
| `/berita` dan `/berita/[slug]` | Berita, artikel, pengumuman | articles, categories |
| `/galeri` dan `/galeri/[slug]` | Album dan dokumentasi | albums, album_items |
| `/kerja-sama` | Mitra publik dan pengajuan | partnerships, partners |
| `/aspirasi` | Form dan cek status aman | Sheets gateway |
| `/layanan` | Hub layanan aktif | service_flags |
| `/layanan/volunteer/[slug]` | Lowongan internal dan form | volunteer_openings |
| `/layanan/surat`, `/layanan/inventaris`, `/peluang` | Layanan terkait | service data, flags |
| `/kontak`, `/faq`, `/privasi` | Informasi dan kebijakan | site_pages, faq_items |
| `/cari?q=...` | Pencarian publik | public search projection |

Route portal: `/portal/login`, `/portal/ubah-password`, `/portal` (ringkasan), `/portal/kabinet`, `/portal/pengurus`, `/portal/divisi`, `/portal/akun`, `/portal/proker`, `/portal/agenda`, `/portal/publikasi`, `/portal/media`, `/portal/approval`, `/portal/kerja-sama`, `/portal/aspirasi`, `/portal/volunteer`, `/portal/surat`, `/portal/inventaris`, `/portal/pengaturan`, `/portal/audit`. Tambahkan detail `[id]` atau dialog tergantung kompleksitas form; validasi scope server pada setiap route.

## Kontrak navigasi
- Slug tidak mengandung NIM atau ID rahasia. Slug pengurus unik dan stabil; perubahan nama tidak memutus URL.
- Filter disimpan di query string, misalnya `?periode=2025-2026&divisi=adkesma&page=2`. Nilai invalid dinormalisasi dan query diparameterisasi. Reset halaman saat filter berubah.
- Arsip dapat diakses tanpa login. Draft preview hanya lewat sesi editor yang terotorisasi, `noindex`.
- Login menggunakan redirect relatif yang di-allowlist, bukan open redirect.
- Halaman 404 memberi jalur kembali. Akses portal tanpa izin menghasilkan 403 atau 404 sesuai sensitivitas objek.
- Breadcrumb pada detail; menu aktif sesuai route; tombol kembali tidak membuang filter yang masih relevan.
