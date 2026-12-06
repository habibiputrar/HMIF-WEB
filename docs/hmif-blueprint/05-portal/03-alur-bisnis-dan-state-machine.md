# Alur bisnis dan state machine

## A. Persetujuan publikasi
```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> submitted: author submit
  submitted --> checked: sekretaris cek
  submitted --> changes_requested: minta revisi
  checked --> unit_approved: koordinator approve
  checked --> changes_requested: minta revisi
  unit_approved --> published: Infomed publish
  unit_approved --> changes_requested: final review
  changes_requested --> draft: author buat revision
  published --> draft: buat revision baru
  published --> archived: unpublish/archive
```

`workflow_state` untuk revision terkini, `published_revision_id` untuk publik. Konten published yang masuk draft lagi tetap menampilkan snapshot lama. `archived` menghapus pointer publik atau menonaktifkan publikasi secara eksplisit. Unit tanpa sekretaris dapat menggunakan jalur delegasi yang disahkan, bukan bypass otomatis. Pengurus inti/unit DPP memerlukan jalur review yang ditetapkan. Setiap transition memvalidasi role, scope, revision dan expected lock version. Simpan approval_actions dan audit dalam transaksi. Revisi membutuhkan alasan; author tidak dapat approve sendiri tanpa grant/delegasi yang sah. Publish memeriksa media berizin, slug, required fields dan snapshot; invalidasi cache setelah commit.

## B. Pergantian kabinet
```mermaid
flowchart TD
  A[Buat kabinet atau periode draft] --> B[Isi unit, pengurus, grant]
  B --> C[Validasi data dan persetujuan serah terima]
  C --> D{Siap diaktifkan?}
  D -->|Belum| B
  D -->|Ya| E[Lock dan transaksi aktivasi]
  E --> F[Arsip periode lama dan cabut grant normal]
  F --> G[Aktifkan periode baru]
  G --> H[Audit, commit, revalidasi cache]
  H --> I[Arsip publik lama tetap tersedia]
```

Sebelum aktivasi, preview jumlah unit, role, pengurus, akun, form tujuan dan kontrak kemitraan yang masih berjalan. Pindahkan penanganan layanan terbuka hanya dengan persetujuan dan scope khusus; tidak otomatis memindahkan semua data pribadi ke kabinet baru. Periode lama read-only; koreksi administratif oleh admin dengan `content.correct_archive`/izin organisasi khusus dan alasan. Test concurrent activation: hanya satu berhasil, tidak ada dua active atau arsip hilang.

## C. Kemitraan
`submitted → reviewing → discussion → approved/rejected → active → completed`. `needs_revision` dapat kembali ke submitted setelah revisi yang terotorisasi; `withdrawn` terminal sesuai kebijakan. Pengajuan bukan kontrak: approval aplikasi membuat record partnership draft terpisah; mitra publik setelah izin, periode dan status disahkan. Petugas dapat menambahkan catatan internal dan catatan status publik terpisah. Rejection tidak menampilkan alasan rahasia ke publik. Satu proposal bisa menghasilkan satu atau beberapa partnership dengan scope eksplisit jika HMIF menyetujui.

## D. Layanan lain
| Modul | State dan guard |
|---|---|
| Aspirasi | received → reviewing → in_progress → resolved/closed; catatan privat dipisah dari status publik; status Sheet otoritatif |
| Volunteer | submitted → screening → accepted/rejected; withdrawn oleh pemilik terverifikasi; tidak ubah setelah deadline tanpa otorisasi |
| Registrasi event | submitted → confirmed/waitlisted/cancelled; kapasitas dan window diperiksa transaksi |
| Surat | submitted → reviewing → approved/rejected → issued → closed; issued memerlukan dokumen output privat |
| Inventaris | requested → approved/rejected → borrowed → returned → closed; approval reservasi kuota/tanggal, catat kondisi kembali |
| Kontak | received → assigned → answered → closed; tidak berubah menjadi aspirasi otomatis |

Semua perubahan service menggunakan transition allowlist, tidak menerima `state` arbitrary dari browser. Public lookup mengembalikan status dan public_note minimum. Idempotency untuk submit dan operasi eksternal. Audit tidak berisi isi aspirasi, password, token, proposal atau NIM lengkap.
