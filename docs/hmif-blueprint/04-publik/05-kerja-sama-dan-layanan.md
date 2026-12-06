# Kerja sama, aspirasi dan layanan mahasiswa

## Kerja sama publik
Halaman menjelaskan sponsorship (dana/produk/fasilitas), media partner, community partner, academic partner dan kolaborasi lain. Manfaat/paket sponsor hanya yang telah disepakati HMIF; jangan mengarang nominal atau jumlah audiens. Tampilkan mitra terverifikasi per event/periode; tidak otomatis menjadi sponsor aktif. Form: jenis, nama organisasi, PIC, email, telepon opsional, event opsional, deskripsi, proposal PDF opsional, consent. Proposal privat; preview data sebelum kirim; Turnstile dan rate limit. Setelah sukses berikan nomor referensi dan token akses acak atau kanal email terverifikasi, bukan membuka isi dengan nomor saja.

## Aspirasi
Form native mengikuti tema website; bukan Google Forms embed. Nama dan kontak opsional, kategori, pesan, pilihan anonim, consent; lampiran hanya jika ada jalur privat yang disetujui (default nonaktif). Mode anonim tidak mengumpulkan NIM atau identitas melalui field tersembunyi. Jangan menjanjikan anonim absolut jika infrastruktur mencatat metadata teknis; kebijakan jelaskan minimisasi. Gunakan Sheets via server dan Apps Script. Status dan ringkasan tindak lanjut hanya melalui token aman; jangan menampilkan daftar aspirasi publik. Detail integrasi lihat 06-integrasi.

## Volunteer dan registrasi kegiatan
Daftar lowongan/rekrutmen terbuka, posisi, syarat, window, kapasitas, form dynamic terbatas jenis input aman, consent. Deadline mengikuti server. Status pengajuan `submitted → screening → accepted/rejected` atau `withdrawn`. Hasil pribadi hanya untuk pemilik yang diverifikasi; pengumuman nama publik membutuhkan persetujuan. Panitia hanya melihat pendaftar kegiatan yang ditugaskan. Jangan membuat registrasi pengurus publik dari modul ini.

## Surat, inventaris, peluang dan kontak
- Surat: jenis yang berada dalam kewenangan HMIF, pemohon, tujuan, lampiran, status, dokumen hasil privat; sekretaris berizin menangani. Jangan mengeluarkan surat resmi otomatis tanpa persetujuan.
- Inventaris: katalog barang yang boleh dipinjam, jumlah, tanggal, form; lokasi sensitif/identitas peminjam privat. Reservasi overlap diperiksa atomik, barang kembali dicatat kondisinya.
- Peluang: artikel beasiswa/magang/lomba/seminar dari sumber yang layak; filter deadline dan kategori.
- Kontak: pesan umum tidak menjadi aspirasi otomatis, akses petugas sesuai scope.

## Gating dan acceptance
Feature flags dibaca UI dan server. Jika layanan belum disahkan, tidak ada CTA aktif; direct API mengembalikan 503/403 sesuai kondisi. Jangan menampilkan form simulasi pada produksi. Uji SVC-01 sampai SVC-04: payload valid tersimpan tepat satu kali; spam ditolak; pengguna hanya dapat memantau miliknya; deadline dan kuota ditegakkan; attachment tidak terbuka; admin yang tidak berwenang tidak dapat membuka data.
