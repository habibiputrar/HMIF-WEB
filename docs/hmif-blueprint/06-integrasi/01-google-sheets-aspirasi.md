# Integrasi aspirasi: Google Sheets + Apps Script

Tujuan: backend gratis/sederhana dengan form native HMIF. Sheet adalah sumber utama isi dan status aspirasi. Pengembangan memakai akun Google khusus proyek (alamat usulan `hmifunand.web@gmail.com`, belum dibuat/dikonfirmasi); serah terima ke akun yang dikelola organisasi setelah persetujuan. Tidak memakai email pribadi mahasiswa untuk login portal. Sebelum persetujuan organisasi, gunakan sheet uji dan jangan membuka pengumpulan aspirasi sungguhan.

```mermaid
sequenceDiagram
 participant U as Mahasiswa
 participant N as Next.js server
 participant T as Turnstile
 participant G as Apps Script
 participant S as Google Sheets privat
 U->>N: POST aspirasi + idempotency key + captcha
 N->>T: Verifikasi token server-side
 T-->>N: Hasil verifikasi
 N->>N: Validasi, rate limit, HMAC payload
 N->>G: POST envelope bertanda tangan
 G->>G: Verifikasi signature dan waktu
 G->>S: Lock, cek request ID, append tepat sekali
 S-->>G: Ticket tersimpan
 G-->>N: JSON receipt/status
 N-->>U: Konfirmasi dan kode akses rahasia
```

## Kolom Sheet
`ticket_id`, `request_id`, `created_at`, `period_id`, `category`, `is_anonymous`, `name_optional`, `contact_optional`, `message`, `status`, `assigned_account_id`, `public_note`, `private_note`, `access_token_hash`, `updated_at`, `consent_version`. Sheet privat hanya untuk petugas berwenang; idealnya seluruh review dilakukan gateway portal sehingga mutasi bisa diaudit. Akses spreadsheet langsung untuk pengelola terbatas; edit manual dapat melewati audit aplikasi, sehingga tetapkan prosedur dan jangan mengklaim audit lengkap bila edit manual diizinkan. Sheet data dan sheet uji terpisah.

## Kontrak server → Apps Script
Apps Script `doPost(e)` menerima JSON body `{payload, timestamp, nonce, signature}`. Signature HMAC-SHA256 atas representasi byte yang didefinisikan secara eksplisit (mis. `timestamp + '.' + nonce + '.' + base64url(payloadJsonUtf8)`). Secret hanya env server dan Script Properties. Tolak timestamp lewat jendela singkat, signature tidak cocok, nonce replay atau command tidak diizinkan. Gunakan compare yang tidak membocorkan signature; jangan mengandalkan custom HTTP header yang tidak tersedia di event object. HTTPS wajib. Deployment web app yang dapat dipanggil server perlu verifikasi signature di dalam script; URL rahasia saja bukan autentikasi. Jangan memberikan akses publik ke spreadsheet.

Command allowlist: `create`, `lookup_status`, `list_assigned`, `transition`. Request internal list/transition hanya setelah server memverifikasi sesi, permission `aspiration.manage` dan period scope; kirim actor ID dan scope dalam envelope. `LockService` melindungi append/lookup idempotency; periksa request ID sebelum append. Apps Script mengembalikan envelope JSON `ok`, `code`, `data`; server memeriksa isi, tidak hanya HTTP 200. Batasi ukuran payload, waktu eksekusi, retry dan jumlah row yang dibaca. Jika timeout setelah append, retry request ID sama (buat receipt/token deterministik dari secret terpisah + request ID atau mekanisme simpan server aman; jangan membuat token baru tanpa mengikat hash lama). Jangan tulis raw token pada Sheet. Setelah sukses, kembalikan token acak/berentropi tinggi dan tampilkan sekali; lookup hash token, rate limit, status minimum. Gunakan constant-time compare bila implementasi memungkinkan. Jangan meletakkan token di URL query yang tercatat analytics; kirim melalui POST.

## Sanitasi dan privasi
Zod server: kategori enum dari settings, pesan 10–3000 karakter (usulan), nama opsional, email opsional, consent wajib. Mode anonim mengosongkan nama/kontak. Cegah formula injection: tulis sel sebagai string literal, termasuk input berawalan `=`, `+`, `-`, `@`, tab atau CR (gunakan Sheets API RAW atau metode escape yang diuji). Jangan menambahkan formula dari user. Rate limiting persisten, captcha diverifikasi server-side, no-store, log hanya request ID dan code; jangan log payload, IP mentah tanpa kebutuhan, atau isi pengaduan. Retensi disahkan organisasi; hapus/anonymize setelah tujuan selesai sesuai kebijakan. Lampiran default disabled, jika diaktifkan gunakan Storage privat dan pointer yang hanya dibaca petugas.

## Kegagalan dan pengujian
- CAPTCHA gagal: 422/429, tidak ada append.
- Signature invalid: script menolak, jangan lanjut.
- Timeout: tampilkan pengiriman belum terkonfirmasi; retry key sama; jangan success palsu.
- Sheet quota/akses gagal: layanan sementara tidak tersedia; pertahankan form input sementara tanpa localStorage.
- Uji double-click dan request paralel: satu row.
- Uji formula injection, token salah, lookup orang lain, scope lama, script unauthorized, dan reset secret. Jangan menyatakan integrasi siap sampai test end-to-end benar-benar menghasilkan row pada sheet uji.
