# Roadmap implementasi dan instruksi coding agent

Blueprint ini bukan aplikasi jadi dan belum memuat wireframe. Jangan memulai implementasi visual final sebelum desain layar disetujui pengguna. Audit repo existing terlebih dahulu; pertahankan fitur, data, routing dan migration yang sudah benar. Jangan menginisialisasi ulang folder yang sudah berisi kode. Jika file sumber tidak tersedia, buat kontrak impor dan catat blocker, bukan mengarang data.

| Tahap | Output wajib | Gate sebelum lanjut |
|---|---|---|
| 0 Audit | inventory repo, mapping requirement, daftar konflik docs, status nyata | pengguna bisa meninjau rencana |
| 1 Fondasi data | ERD final sesuai repo, SQL migrations, RLS, seed referensi, env example, generated types | fresh DB dan test constraints/RLS |
| 2 Organisasi & auth | import script, preview, akun internal, reset, grant scope, kabinet/divisi/pengurus | ORG dan AUTH tests, tidak bocor NIM |
| 3 Desain | design system tertulis ini, kemudian wireframe/mockup pada fase tersendiri setelah persetujuan | review visual, bukan template generik |
| 4 Publik & CMS | route publik, editor, revisions, approval, media, proker/agenda/berita/galeri | PUB/CMS tests dan visual desktop/mobile |
| 5 Layanan | Apps Script Sheets, kemitraan, volunteer, surat, inventaris, kontak, flags | E2E submit & scope, layanan belum siap disabled |
| 6 Rilis | QA report, staging, backup/restore, deploy runbook, handover | persetujuan organisasi dan smoke test |

## Prompt awal untuk coding agent
Baca README dan seluruh Markdown di folder ini. Jadikan nama tabel pada data dictionary sebagai kontrak kanonik, tetapi jika repo sudah punya schema, buat mapping eksplisit dan migration kompatibel. Mulai dengan audit dan Tahap 1. Buat file SQL nyata pada `supabase/migrations`, seed referensi aman, `.env.example`, `scripts/import-roster.ts`, `scripts/bootstrap-admin.ts` atau padanan repo, dan panduan konfigurasi. Gunakan SQL/RLS tests; jangan mengklaim migration remote sukses tanpa dijalankan. Tidak perlu membuat wireframe atau desain final pada tahap ini. Jangan merusak kode yang sudah berfungsi. Jangan memasukkan NIM atau secret ke Git/public. Jangan mengaktifkan pengumpulan data sebelum disetujui. Laporkan file yang dibuat, command yang dijalankan, hasil, masalah dan requirement yang masih belum selesai. Jangan hanya membuat UI atau menampilkan rencana seolah sudah diimplementasikan.

## Laporan tiap tahap
- Requirement ID dan status (planned/in_progress/blocked/verified).
- File yang diubah dan alasan; migration version; perubahan kontrak API.
- Test ID, command, hasil aktual atau belum dijalankan; link bukti jika ada.
- Keputusan yang diambil tanpa arahan pengguna dan dampaknya.
- Blocker (credential, data sumber, aset, mandat organisasi, hosting) serta langkah konkret untuk menyelesaikan.

Jangan menggandakan dokumen hanya agar jumlah file terlihat besar. Satu sumber kebenaran untuk schema, permission, routing dan workflow. Jika perubahan menyentuh salah satu, update dokumen kanonik dan test yang terhubung.
