# Pedoman desain tertulis: Institutional Editorial

Dokumen ini menetapkan karakter visual dan aturan komponen, **bukan wireframe atau mockup**. Referensi utama adalah identitas HMIF dan foto dokumentasi asli. Jangan menghasilkan gambar desain pada tahap ini. Ukuran di bawah adalah baseline yang boleh disempurnakan setelah desain visual disetujui.

## Karakter visual
Website organisasi mahasiswa yang terasa hidup, informatif dan terkurasi, bukan dashboard SaaS pada halaman publik. Gunakan fotografi sebagai bukti aktivitas; tata letak editorial, tipografi jelas, dan ritme antarsection. Tidak perlu membuat semua konten jadi kartu. Pada portal, prioritaskan tabel, form dan efisiensi kerja.

## Palet warna berdasarkan logo HMIF
| Token | Light | Dark | Fungsi |
|---|---|---|---|
| background | #F5F8FC | #101A33 | kanvas halaman |
| surface | #FFFFFF | #192747 | panel/form |
| foreground | #17223B | #F4F7FC | teks utama |
| muted-foreground | #52627A | #B1BED2 | metadata |
| border | #DCE4EF | #304163 | garis seperlunya |
| primary | #1A2B57 | #A8B9FF | identitas/navy dan CTA |
| primary-text | #FFFFFF | #101A33 | teks pada primary |
| accent-cyan | #00DCDC | #00DCDC | sorotan dan CTA alternatif |
| accent-teal | #008687 | #29B6AE | aksen pendukung |
| accent-gold | #E8A83E | #F2BD62 | aksen editorial/agenda |
| accent-lavender | #7774D6 | #AAA7FF | kategori/ilustrasi terbatas |

Warna logo yang terlihat: navy `#1A2B57`, cyan `#00ECEC`, teal `#008687`, dan putih. Karena file logo yang tersedia memiliki latar hitam di luar emblem, verifikasi berkas PNG transparan resmi sebelum produksi; jangan gunakan hitam itu sebagai warna identitas. Gunakan semantic token CSS, bukan hex tersebar pada JSX. Cyan logo adalah aksen visual, bukan warna body text di atas putih; untuk teks tautan gunakan navy/teal yang lolos kontras. Uji kontras WCAG AA (4,5:1 teks normal, 3:1 teks besar dan kontrol relevan). Status error/sukses memiliki ikon dan teks, tidak hanya warna. Dark mode bukan sekadar invert; foto tidak di-invert, kedalaman permukaan dibedakan tonal, border tidak menyala. Pilihan system/light/dark disimpan lokal, hindari flash tema dan hydration mismatch.

## Komposisi warna dan tipografi
Usulan: Plus Jakarta Sans untuk headline/heading, Inter untuk isi; gunakan `next/font` atau font lokal berlisensi. Maksimal dua family, subset latin yang diperlukan. Hero desktop 48–64px dengan line-height 1,08–1,18; mobile 34–42px. H2 32–40px desktop dan 26–32px mobile, H3 20–24px, body 16–18px, metadata 13–14px. Jangan gunakan semua teks kapital atau letter spacing lebar. Headline persis `HMIF Universitas Andalas` tanpa titik. Gunakan line break alami bila sempit.

Aturan proporsi warna halaman publik: 60–70% latar terang/netral, 20–30% navy dan warna teks, 5–10% aksen gabungan. Jangan menaruh cyan, teal, emas, dan lavender dalam satu komponen; pilih satu aksen utama per section, warna lain untuk konteks berbeda. Contoh: agenda memakai teal, berita memakai cyan sebagai garis/ikon, penanda penting memakai emas. Portal internal lebih tenang: navy, putih, abu kebiruan, dan status semantik. Status error/sukses tetap memakai token status tersendiri.

Skala spacing 4/8/12/16/24/32/48/64/80/96 px. Max content width 1240px; padding sisi 24–40 desktop, 16–20 mobile. Section spacing 64–96 desktop, 40–56 mobile. Radius gambar 4–12px sesuai konteks; button 6–10px; badge kecil seperlunya. Tidak semua section punya border, shadow atau background berbeda. Hindari glassmorphism, glow, gradient dekoratif, bento card yang tidak beralasan, gradient text, blob, dot grid, angka palsu, marquee sponsor palsu, slogan pemasaran AI. Overlay foto boleh berupa gradasi gelap transparan karena memiliki fungsi keterbacaan.

## Komponen
| Komponen | Aturan |
|---|---|
| Navbar | Satu tingkat; hapus topbar pengulang identitas; logo proporsional; aktif berupa underline/warna; dropdown terkelompok; portal tidak mendominasi |
| Link | Teks jelas, underline pada konteks isi, focus visible; CTA menuju route nyata |
| Button | Primary solid, secondary outline/text; satu primary per konteks; disabled dengan alasan; loading mencegah submit ganda |
| Section heading | Judul + deskripsi singkat jika perlu; link lihat semua; hindari badge dekoratif di tiap judul |
| Artikel | Satu visual unggulan bila konten cukup; lainnya daftar editorial dengan metadata; gambar berizin |
| Pengurus | Nama/jabatan terbaca, avatar inisial atau ikon netral jika null, tanpa kotak besar kosong; tidak tampilkan NIM |
| Form | Label di luar input, helper hanya relevan, error inline, summary error aksesibel, tombol sesuai tindakan |
| Tabel portal | Header sticky bila panjang, kolom prioritas, filter/pagination, overflow lokal pada mobile; aksi berizin |
| Empty state | Pesan singkat sesuai data, aksi yang benar-benar tersedia; jangan menampilkan kalimat teknis simulasi |

## Logo dan aset
Gunakan `public/assets/logos/hmif/hmif-primary.png` jika tersedia, periksa alpha channel dan proporsi asli. Siapkan varian horizontal untuk navbar dan footer hanya dari aset resmi; jangan menggambar ulang atau mengubah warna emblem. Pada header terang, gunakan logo tanpa bidang hitam dan ruang kosong yang cukup; pada bidang navy gunakan versi resmi yang kontras. Simpan versi sumber. Jangan menghasilkan ulang emblem atau menghapus bagian internal logo. Logo kabinet tidak ada; nama dan periode cukup. Hero desktop/mobile: `public/assets/images/hero/hero-home.webp` dan opsional `hero-home-mobile.webp`; tidak membuat berkas palsu. Media CMS dapat mengganti aset melalui Storage dan menyimpan focal point. Foto pengurus kosong sampai diverifikasi. Aset yang belum tersedia dicatat di daftar blocker, bukan ditutupi dokumentasi palsu.

## Kriteria kualitas visual
Review nyata di browser desktop 1440×900, laptop 1366×768, mobile 390×844 dan 320px. Bandingkan dengan desain final setelah dibuat pada tahap berikutnya. Periksa bahwa navbar tidak wrap, hero tidak berupa kartu besar, teks tidak menutupi subjek, tidak ada overflow, rasio foto benar, dan page tanpa foto tetap ringkas. Jangan menyebut pixel-perfect sebelum wireframe/mockup disetujui.


## Tata letak dan responsivitas
Gunakan grid 12 kolom di desktop untuk komposisi editorial, bukan agar semua konten berbentuk kartu. Halaman publik boleh memvariasikan lebar teks, foto, dan daftar; halaman portal memakai satu kolom kerja utama dengan sidebar yang bisa diciutkan. Navbar publik memiliki identitas di kiri, navigasi inti di tengah/kanan, dan tombol Portal Anggota sebagai aksi sekunder yang jelas. Pada mobile, ubah ke menu drawer yang bisa dioperasikan keyboard; hindari menjejalkan seluruh menu ke satu baris. Konten utama tidak boleh tertutup header sticky.

Bangun urutan yang konsisten: navigasi, breadcrumb bila halaman dalam, judul halaman, konten, lalu footer. Beri satu titik fokus visual per viewport. Gunakan foto dokumentasi HMIF dengan crop yang menjaga subjek; jangan jadikan semua section sebagai panel berwarna. Terapkan rasio media konsisten dan sediakan fallback yang memang dirancang, bukan kotak kosong. Pada layar 320px, tabel portal boleh bergulir di area tabel saja atau berubah menjadi daftar berlabel; seluruh halaman tidak boleh bergulir horizontal.

## Aksesibilitas visual
Pastikan fokus keyboard selalu terlihat, urutan heading tidak meloncat, kontrol memiliki label, ikon dekoratif disembunyikan dari pembaca layar, dan target sentuh sekitar 44×44px. Jangan mengandalkan hover untuk mengungkap fungsi. Teks di atas foto memakai overlay yang diuji pada crop desktop dan mobile. Tambahkan alt text bermakna pada foto editorial; alt kosong untuk dekorasi. Uji kontras juga pada hover, disabled, focus, dan dark mode.
