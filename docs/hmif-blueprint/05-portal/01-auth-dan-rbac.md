# Autentikasi dan hak akses portal

## Akun internal
Username `nama@boedi.hmif`, `nama@edelweiss.hmif`, `nama@akasia.hmif`, `nama@vistara.hmif`. Ini identifier internal, bukan alamat email. Akun individual (bukan akun bersama per jabatan); jika bentrok, gunakan nama kedua atau suffix angka yang stabil. Username case-insensitive dan unik. Super Admin membuat akun dengan penugasan sah; tidak ada signup publik. Kabinet lama disiapkan sebagai arsip, tidak diaktifkan otomatis. Akun aktif hanya untuk pengurus yang ditunjuk/diotorisasi. Satu orang dapat memiliki lebih dari satu akun periode bila diperlukan; `person_id` tetap sama.

Supabase Auth memakai identitas email/password atau metode yang didukung. Untuk username-only UI, gunakan mapping privat di server: username → identitas auth internal yang unik pada namespace/domain yang dikuasai proyek, tidak diklaim sebagai mailbox pribadi. Provision user melalui Admin API server, jangan kirim email ke mailbox tidak nyata. Konfirmasi akun dilakukan lewat proses administrasi terverifikasi; reset ditangani admin, bukan email reset palsu. Matikan signup publik pada konfigurasi Auth. Jangan membuat autentikasi/password hash kedua sendiri. Simpan hanya `auth_user_id` dan username pada tabel akun.

```mermaid
sequenceDiagram
 participant A as Super Admin
 participant S as Next.js server
 participant D as Database
 participant H as Supabase Auth
 A->>S: Buat akun + membership + role
 S->>D: Cek izin, scope, username unik
 S->>H: Admin createUser dengan password acak
 H-->>S: Auth user ID
 S->>D: Commit akun dan grant, must_change_password
 S-->>A: Kredensial sementara satu kali
 Note over S,D: Jika commit gagal, nonaktifkan/hapus user orphan secara aman
```

Password sementara acak kuat, tidak disimpan plaintext atau dikirim melalui log. Diserahkan melalui kanal privat yang disepakati setelah verifikasi pengurus. Login: normalisasi username, rate limit, mapping server, autentikasi, session cookie aman, verifikasi account active + grant, redirect. Pesan gagal generik agar tidak mengungkap username yang valid. Jika `must_change_password`, hanya route perubahan password/logout yang tersedia; permission helper juga menolak mutasi. Setelah perubahan berhasil, server clear flag dan audit. Reset: admin verifikasi identitas, invalidate sesi sesuai kemampuan provider, buat kredensial sementara baru. Nonaktifkan akun dengan status DB dan revoke/ban session sesuai Auth; RLS memeriksa status aktif sehingga token lama tidak memberi akses.

## Matriks izin
Legend: R baca, D draft, E edit, A approve, P publish, M manage. Semua izin non-global dibatasi period/unit dan status account. Matriks proposal, mandat final HMIF.
| Role | Organisasi | Konten unit | Approval | Publish | Layanan sensitif | Akun |
|---|---|---|---|---|---|---|
| Super Admin | M global | M | sesuai grant | sesuai grant | **tidak otomatis** baca isi aspirasi; izin terpisah | M |
| Kahim/Wakahim | R periode, koreksi via admin | R periode | approval tertentu bila diberi | tidak default | ringkasan tanpa PII | tidak |
| Sekretaris Umum | R/E sesuai mandat | D/E administratif | sesuai mandat | tidak | surat bila ditugaskan | tidak |
| Bendahara | R sesuai mandat | D terkait | tidak default | tidak | data kerja sama jika mandat | tidak |
| Koordinator | R unit | D/E unit | A unit | tidak | hanya permission khusus | tidak |
| Sekretaris divisi | R unit | D/E unit | cek kelengkapan | tidak | hanya permission khusus | tidak |
| Anggota | R unit | D/E draft sendiri | submit/revisi | tidak | tidak | tidak |
| Infomed publisher | R periode | R/E review | final review | P periode | tidak default | tidak |
| DPP | R pengawasan yang disahkan | R terbatas | tidak default | tidak | agregat bila diberi | tidak |
| Petugas aspirasi | R minimum | tidak default | tidak | tidak | R/E sheet gateway terbatas | tidak |
| Petugas kemitraan/volunteer/surat/inventaris | R minimum | tidak default | sesuai mandat | tidak | hanya layanan dan scope ditugaskan | tidak |

Permission keys: `organization.manage`, `identity.manage`, `accounts.manage`, `roles.manage`, `content.create`, `content.edit_own`, `content.edit_unit`, `content.check`, `content.approve_unit`, `content.publish`, `content.correct_archive`, `media.upload`, `media.approve`, `partnership.manage`, `aspiration.manage`, `volunteer.manage`, `registration.manage`, `letter.manage`, `inventory.manage`, `contact.manage`, `settings.manage`, `audit.read`. Role permission bukan string yang dikirim frontend. Unit scope diwariskan hanya dari grant yang eksplisit; admin global menggunakan grant global yang allowlisted. Tidak ada self-grant.

## Pengujian akses
Uji direct REST/API, bukan tombol saja: anggota A edit draft B ditolak; koordinator HRD tidak approve Infomed; Infomed publish sebelum unit approval ditolak; role lama setelah pergantian kabinet ditolak meski cookie belum kedaluwarsa; user tanpa identity.manage tidak dapat mengambil NIM; reset tidak dapat dilakukan oleh user sendiri untuk orang lain. Jangan beri akses aspirasi ke seluruh admin secara default.
