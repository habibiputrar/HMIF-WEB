# Deployment, performa, backup dan serah terima

## Hosting
Next.js pada Vercel disarankan untuk evaluasi performa (region backend dekat Supabase, mis. Singapore bila tersedia). Netlify tetap alternatif untuk produksi jika paket Vercel tidak sesuai kebutuhan organisasi. Paket gratis, kuota, region dan aturan penggunaan dapat berubah; periksa ketentuan resmi masing-masing provider pada saat deployment, khususnya sponsorship dan penggunaan organisasi. Jangan mengklaim Vercel selalu lebih cepat tanpa benchmark. Database Supabase sedekat mungkin dengan compute; CDN mempercepat aset statis, tetapi latency query tetap dipengaruhi lokasi backend dan query. Tidak ada biaya bulanan yang dijamin dalam spesifikasi ini.

## Langkah rilis
1. Repository privat jika memuat dokumen internal; `.gitignore` `private-data/`, `.env*` kecuali `.env.example`, backup, dan hasil impor. Periksa riwayat Git agar secret/NIM tidak pernah ter-commit.
2. Siapkan staging Supabase, Auth, Storage, Sheet uji; konfigurasi feature flags default aman; jalankan migration dan seed referensi.
3. Import data privat yang disetujui, review konflik, cek totals. Bootstrap Super Admin lewat script server yang menerima secret dari environment/prompt aman, bukan password default.
4. Jalankan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` atau script repo setara; E2E dan RLS test. Verifikasi output aktual.
5. Deploy preview staging; uji host callbacks, session cookies, API, captcha hostname, cache invalidation, image optimization. Jangan memberi preview secret produksi.
6. Setelah persetujuan, backup prod, terapkan migration kompatibel, deploy, smoke test dari Indonesia. Custom domain dan DNS dikelola akun organisasi. Rollback aplikasi jika perlu; migration data membutuhkan rencana forward fix/restore yang disetujui.

## Performa
Hero foto pakai ukuran responsive, preload/priority hanya aset LCP, AVIF/WebP jika cocok, dimensi eksplisit. Thumbnail galeri lazy-load. Font subset dan hindari terlalu banyak weights. Konten publik caching/revalidation; tidak cache portal, draft atau private ticket. Pagination DB-side, select kolom minimum, index FK dan filter. Hindari N+1; query plan untuk daftar besar. Gunakan server components, client boundary motion kecil. Ukur LCP, INP, CLS, TTFB, ukuran JS dan jumlah request di mobile throttling; bandingkan deploy Vercel/Netlify dengan dataset, cache warm/cold, region dan perangkat yang sama. Target performa bukan klaim hasil.

## Operasional dan backup
Tetapkan pemilik akun GitHub, hosting, Supabase, Google, domain; MFA jika didukung; akses cadangan organisasi. Jadwal backup berdasarkan risiko: ekspor DB terenkripsi dan Sheet privat berkala sesuai kebijakan, metadata media dan objek penting, simpan di lokasi terbatas; jangan simpan backup PII di repo. Periksa kemampuan backup provider yang berlaku dan uji restore di staging. Tetapkan RPO/RTO yang realistis (usulan awal RPO 24 jam, RTO 1 hari kerja, perlu persetujuan). Monitor error rate, form failure, storage/quota, cert/domain expiry tanpa payload sensitif. Jika terjadi kebocoran, disable layanan terkait, rotate key, revoke sessions, identifikasi dampak dan lakukan pemberitahuan sesuai kebijakan/ketentuan yang berlaku.

## Serah terima
Inventaris akses, dokumentasi environment tanpa nilai rahasia, daftar migration, versi release, data source register, backup terakhir dan bukti restore, daftar layanan aktif, petugas data, prosedur reset, backlog. Cabut akses kabinet lama, rotasi secret yang pernah diketahui, delegasikan aspirasi yang masih berjalan dengan persetujuan khusus. Jangan hapus arsip. Review role setidaknya setiap pergantian kabinet.
