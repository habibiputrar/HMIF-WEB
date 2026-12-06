# Motion, interaksi dan aksesibilitas

Animasi mendukung orientasi, hierarki dan feedback, bukan menutupi layout yang buruk. Implementasi disarankan dengan Motion for React untuk komponen kecil yang memerlukan client boundary; CSS transition untuk hover sederhana. Tidak membuat mockup pada dokumen ini.

| Interaksi | Durasi awal | Perilaku |
|---|---:|---|
| Hero entrance | 400–600 ms | label, headline, deskripsi, CTA masuk dengan stagger 70–90 ms; opacity dan translate Y 8–16px; foto tampil sejak awal untuk LCP |
| Scroll reveal | 350–500 ms | section muncul sekali ketika 15–25% terlihat; jangan animasikan seluruh daftar panjang |
| Hover link/button | 150–200 ms | perubahan warna/underline; tekan scale ringan bila relevan |
| Hover thumbnail | 180–250 ms | perubahan crop kecil, judul tetap stabil |
| Dropdown/drawer | 180–240 ms | opacity dan transform; focus trap, Esc, restore focus |
| Theme change | 150–200 ms | transisi warna terpilih, tidak semua property |
| Route change | opsional 120–180 ms | hanya jika kompatibel, jangan menghalangi navigasi |

Easing usulan `cubic-bezier(.22,1,.36,1)` untuk entrance. Hindari scroll hijacking, parallax berat, bounce, cursor trail, loading overlay, dan opacity 0 yang menyebabkan konten SSR hilang saat JavaScript gagal. `prefers-reduced-motion` menonaktifkan transform/stagger; konten tetap langsung terlihat. Animasi tidak mengubah dimensi layout (hindari animate width/height pada konten utama). Gambar hero jangan menunggu entrance JS untuk dimuat.

## Pola interaksi
- Navbar: state aktif, klik dan keyboard berfungsi. Drawer membuka focus pertama; Esc dan klik luar menutup.
- Filter: perubahan query, status loading lokal; fokus tidak hilang, hasil diumumkan via aria-live yang tidak bising.
- Dialog destruktif: tampilkan nama item dan konsekuensi; tombol cancel aman; confirm disabled saat berjalan.
- Lightbox: tombol sebelumnya/berikutnya, caption, Esc, focus restore; video tidak autoplay dengan audio.
- Form: validasi inline, fokus ke error pertama, retry dengan idempotency key yang sama, sukses hanya setelah backend mengonfirmasi.
- Portal: feedback singkat, tidak menggunakan toast sebagai satu-satunya penjelasan error penting; konflik edit memberi pilihan muat ulang atau salin draft.

## Pengujian
Uji keyboard penuh, kontras, focus ring, reduced motion, pembaca layar untuk label, 200% zoom dan 320px. Uji perangkat lambat; entrance tidak menghalangi CTA. Periksa tidak ada CLS akibat animasi. Rekam atau amati browser sebelum menyatakan motion berjalan; screenshot saja tidak membuktikan animasi.
