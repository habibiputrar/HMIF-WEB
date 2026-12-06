# Visi produk dan ruang lingkup

**Status:** spesifikasi rancangan v1.0, 6 Desember 2026. Bukan laporan aplikasi yang sudah berjalan. Website HMIF Universitas Andalas merupakan portal informasi publik sekaligus sistem operasional organisasi lintas periode. Satu sistem dipertahankan ketika kabinet berganti; tidak membuat ulang website atau database setiap tahun.

## Sasaran
- Pengunjung menemukan informasi organisasi, pengurus, agenda, program kerja, publikasi, dokumentasi dan kanal kerja sama secara cepat.
- Pengurus dapat berkontribusi dan bekerja sesuai jabatan, divisi dan periode. Infomed menjaga kualitas publikasi tanpa menjadi satu-satunya pihak yang harus menginput semua data.
- Super Admin dapat melakukan serah terima kabinet, mengelola identitas, hak akses, dan konfigurasi tanpa mengubah source code.
- Mahasiswa dapat mengirim aspirasi tanpa akun; calon mitra dapat mengajukan kerja sama tanpa harus menghubungi pengembang website.

## Aktor dan kebutuhan
| Aktor | Kebutuhan | Indikator keberhasilan |
|---|---|---|
| Pengunjung umum | Cari kabinet, kegiatan, berita | Informasi ditemukan melalui navigasi dan pencarian |
| Mahasiswa Informatika | Aspirasi, peluang, rekrutmen, layanan | Pengajuan tercatat, privasi dijaga |
| Calon mitra | Informasi kerja sama dan pengajuan | Proposal diterima oleh petugas berwenang |
| Anggota divisi | Draft, dokumentasi, tugas | Tidak perlu berbagi akun atau password |
| Sekretaris/koordinator | Verifikasi dan pengelolaan divisi | Alur persetujuan dapat ditelusuri |
| Infomed | Kurasi konten dan publikasi | Hanya konten yang layak terbit |
| Pengurus inti/DPP | Pengawasan sesuai mandat | Data tersedia tanpa akses berlebihan |
| Super Admin | Siklus kabinet, akses, konfigurasi | Serah terima tidak menghapus arsip |

## Batas scope
Tidak membangun sistem akademik Unand, pembayaran online, e-voting, sistem keuangan penuh atau jejaring sosial. Bendahara dapat diberi akses administratif yang diperlukan, bukan berarti otomatis tersedia modul akuntansi. Pengajuan surat, inventaris, volunteer, informasi peluang dan kanal kontak didukung, tetapi aktivasi publik bergantung persetujuan organisasi. Aspirasi menggunakan Sheets sebagai sumber isi laporan, bukan menduplikasi seluruh data di PostgreSQL.

## Keputusan yang dipertahankan
Logo resmi HMIF transparan; kabinet tidak punya logo resmi; foto pengurus kosong dahulu; dokumentasi asli diprioritaskan; dua tema; headline tanpa titik; visual fotografis, bukan AI slop; animasi halus; username internal dengan suffix kabinet; semua pengurus boleh diberi akun terbatas; tidak ada registrasi pengurus publik; prioritas biaya rendah. Tidak ada kalimat simulasi atau placeholder teknis pada UI produksi. Jika integrasi belum siap, layanan disembunyikan atau dinonaktifkan dengan pesan operasional yang wajar.

## Ukuran keberhasilan (target, bukan hasil)
Semua 154 penugasan pada sumber terakhir dapat diimpor dan direkonsiliasi; tidak ada NIM pada endpoint publik; approval lintas divisi ditolak; pergantian kabinet atomik; setiap form aktif tersimpan secara nyata; LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 pada pengukuran lapangan persentil 75 jika tersedia; target Lighthouse 90+ untuk halaman publik dengan kondisi uji tercatat. Tidak mengklaim angka sebelum diuji.
