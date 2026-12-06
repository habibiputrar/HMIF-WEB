# Test plan dan definition of done

Gunakan unit tests (validation, permission calculation, state transition), integration tests (PostgreSQL constraints/RLS, storage, gateway), browser E2E (Playwright atau setara), dan audit visual manual. Database test lokal/staging terisolasi; fixture sintetis hanya pada test, bukan UI produksi. Catat command, environment, waktu, hasil dan blocker. Tidak mengklaim sudah lulus dari spesifikasi ini.

| Test ID | Requirement | Skenario | Expected |
|---|---|---|---|
| T01 | ORG-01 | Dua concurrent aktivasi | Maks satu active; arsip utuh |
| T02 | ORG-01 | Boedi dua periode | Tidak menggandakan anggota; filter terpisah |
| T03 | ORG-02 | Import 154 row referensi | Rekonsiliasi per kabinet, konflik dilaporkan |
| T04 | ORG-02 | NIM sama lintas kabinet | Satu person jika match, banyak membership |
| T05 | ORG-02 | GET REST/HTML/OG publik | NIM/PDH privat tidak terbaca |
| T06 | ORG-03 | Mapping angkatan belum disahkan | Kode null, tidak menebak |
| T07 | ORG-03 | Kode PDH collision | Commit ditolak dan review |
| T08 | AUTH-01 | Login username/password | Sesi aman, tidak membutuhkan Gmail |
| T09 | AUTH-01 | Signup publik/reset palsu | Ditolak, tidak mengirim mailbox fiktif |
| T10 | AUTH-02 | Akun inactive/token lama | API/RLS ditolak |
| T11 | AUTH-02 | Anggota edit draft anggota lain | 403 |
| T12 | AUTH-02 | Koordinator lintas divisi approve | 403 |
| T13 | AUTH-02 | User self-grant atau read private identity | Ditolak |
| T14 | CMS-01 | Submit, revisi, cek, approve, publish | Audit lengkap, state valid |
| T15 | CMS-01 | Edit konten published | Snapshot lama sampai revision publish |
| T16 | CMS-01 | Dua editor versi sama | Konflik 409 tanpa overwrite |
| T17 | PUB-03 | Proker rencana | Label status benar |
| T18 | PUB-04 | Media privat / file MIME palsu | Ditolak publik/unggah |
| T19 | SVC-01 | Submit valid + retry key sama | Satu row Sheet, receipt konsisten |
| T20 | SVC-01 | HMAC invalid, formula injection | Invalid ditolak; literal tidak dieksekusi |
| T21 | SVC-01 | Anonymous mode + token salah | Identitas kosong, lookup ditolak |
| T22 | SVC-01 | Timeout Sheets | Tidak memberi success palsu |
| T23 | SVC-02 | Proposal PDF dan approval | Privat, partner tampil setelah approval |
| T24 | SVC-03 | Deadline/kapasitas event race | Server menolak/menangani waitlist secara atomik |
| T25 | SVC-04 | Loan overlap dan surat unauthorized | Tidak overbook, dokumen tidak bocor |
| T26 | SVC-04 | Flag disabled + direct API | UI tersembunyi, submit ditolak |
| T27 | UI-01 | 1440/1366/390/320px, kedua tema | Logo transparan, tidak overflow, hierarki baik |
| T28 | UI-01 | Hero tanpa foto | Ringkas, tidak ada kotak kosong/palsu |
| T29 | UI-02 | Keyboard, reduced motion | Konten terlihat, focus dan dialog berfungsi |
| T30 | OPS-01 | Fresh local migrations + seed | Schema lengkap, constraints/RLS aktif |
| T31 | OPS-01 | Build, lint, typecheck | Lulus atau error dilaporkan |
| T32 | OPS-02 | Restore backup dan pergantian admin | Data utuh, akses lama dicabut |
| T33 | AUTH-02 | Petugas umum akses aspirasi | Ditolak, termasuk Super Admin tanpa grant layanan |
| T34 | PUB-03 | Unpublish | Cache dan sitemap diperbarui |
| T35 | SVC-02 | CAPTCHA/rate limit | Tidak tersimpan jika invalid |

## Definition of done per modul
- Route dan aksi nyata; backend tersambung; status/error/loading/empty tersedia; tidak ada simulasi yang disamarkan sebagai produksi.
- Schema dan migration diterapkan di lokal/staging, RLS dan API diuji; data privat tidak terekspos.
- Validasi responsive, kedua tema, keyboard, reduced motion dan audit visual setelah mockup disetujui.
- Acceptance ID ditandai dengan bukti (test output, screenshot, atau rekaman motion jika tersedia). Fitur blocked tercatat dengan alasan, bukan ditandai selesai.
- Deployment belum boleh membuka layanan pengumpulan data pribadi sebelum organisasi memberi izin dan konfigurasi produksi diuji.
