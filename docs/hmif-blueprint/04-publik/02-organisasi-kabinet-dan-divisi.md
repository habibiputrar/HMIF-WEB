# Organisasi, arsip kabinet, divisi dan profil

## `/organisasi` dan `/kabinet`
Halaman organisasi menampilkan periode aktif, pengurus inti (Kahim, Wakahim, sekretaris, bendahara), DPP jika ada, lalu unit/divisi berdasarkan urutan administratif yang dapat diatur. Gunakan pengelompokan semantik, bukan menampilkan semua orang dalam satu grid tanpa struktur. Arsip kabinet menampilkan empat nama kabinet, lima periode, filter periode, ringkasan dan tautan detail. Jangan tampilkan kabinet sebagai logo buatan. Periode yang belum lengkap tetap dapat diberi keterangan arsip belum lengkap jika disetujui.

## `/kabinet/[cabinet]/[period]`
- Tampilkan nama, periode, status aktif/arsip, deskripsi/visi-misi jika tersedia, pimpinan, unit, program, kegiatan, berita dan album terkait.
- Filter seluruh konten berdasarkan `period_id`, bukan nama kabinet. Boedi Oetomo memiliki dua periode; jangan menyamakan struktur atau anggota kedua periode.
- Status aktif hanya satu; arsip tetap memiliki URL stabil dan data read-only bagi pengurus biasa.
- Jangan menampilkan DPP kosong sebagai organisasi yang tidak memiliki DPP. Bedakan belum tersedia dan tidak ada menurut sumber.

## Detail divisi
Nama resmi sesuai periode, fungsi/deskripsi, koordinator/ketua, sekretaris atau sekretaris bendahara, anggota, proker, publikasi dan dokumentasi. DPP dan pengurus inti ditangani sebagai unit khusus, bukan dipaksakan menjadi divisi. Public Relation lama tidak otomatis diganti Eksternal; Adkesma dan ADVANCE mengikuti nama historis. Filter berdasarkan slug unit + periode. Perubahan label jabatan tidak mengubah label historis membership lama.

## Profil pengurus
Nama, foto opsional (avatar inisial), jabatan, divisi, kabinet, riwayat penugasan publik. Jangan tampilkan NIM, kode PDH penuh, username login, email privat, atau URL sumber verifikasi pada HTML, JSON publik, OG metadata maupun pencarian. Jika dua nama mirip, tampilkan profil terpisah hingga admin mengonfirmasi identitas. Riwayat hanya dari membership yang sah; jangan mengarang biografi. Foto asli dengan consent dan alt text, bukan hasil generasi wajah.

## Data, filter, dan acceptance
Query `people` public projection + `memberships` + `org_units` + `positions` + `cabinet_periods` yang terbit. `?periode=&unit=&jabatan=&q=`; pencarian nama case-insensitive, pagination pada daftar panjang. Jika periode aktif belum ada, arahkan ke arsip. Jika unit tidak ditemukan, 404; tidak fallback diam-diam ke periode lain. Uji ORG-01, ORG-02, PUB-02: setiap arsip benar; satu orang dapat memiliki beberapa membership; foto kosong aman; private identity tidak dapat diambil melalui endpoint atau Supabase REST publik.
