# Galeri dokumentasi dan pengelolaan referensi foto

Galeri menampilkan album per kabinet, periode, kegiatan dan unit, bukan kumpulan poster acak. Filter tahun, kabinet, jenis media (foto, poster, video), acara dan pencarian caption. Album detail menampilkan cover, tanggal jika terverifikasi, deskripsi, kredit, sumber posting dan grid media berizin. Lightbox keyboard-accessible; tidak memuat gambar full-resolution untuk seluruh thumbnail. Video click-to-play. Jika media belum lengkap, tampilkan album hanya bila ada isi layak publikasi, atau ringkasan tekstual yang jelas.

## Kurasi sumber Instagram
Gunakan katalog dokumentasi yang pernah disiapkan sebagai daftar kandidat; file katalog belum tersedia kembali pada paket ini. Verifikasi akun resmi, URL posting, periode, judul, konteks dan izin penggunaan sebelum mengimpor. Jangan menganggap nama handle yang mirip sebagai akun sama. Jangan mengambil seluruh posting secara otomatis melewati batas akses platform. Pengurus dapat mengunggah banyak file yang sudah diizinkan; katalog eksternal tidak otomatis memberi hak publikasi. Logo sponsor di poster tidak cukup sebagai bukti kerja sama yang masih aktif.

## Metadata media
`media_assets` menyimpan object key, MIME, bytes, dimensi, source URL, credit, alt, caption, period/unit, rights state, visibility, actor. Upload ke bucket private staging, validasi file/magic bytes dan ukuran; kompres gambar, hilangkan EXIF lokasi yang tidak dibutuhkan; approve hak, baru buat versi publik. Cover dan thumbnail mengacu media yang sah. Jangan delete objek yang masih dipakai revision atau album. File yang ditolak/abandoned dibersihkan sesuai retensi. Batas usulan: gambar 8 MB input, PDF 10 MB, video di-host eksternal yang berizin atau dibatasi sesuai kuota; angka dapat disesuaikan setelah pengujian.

## Acceptance
PUB-04: filter dan pagination berjalan; gambar rusak memiliki fallback netral; lightbox bisa ditutup keyboard; sumber dan izin terdokumentasi; media private tidak dapat dimuat lewat URL publik; hapus foto yang masih direferensikan ditolak; tidak ada dokumentasi fiktif.
