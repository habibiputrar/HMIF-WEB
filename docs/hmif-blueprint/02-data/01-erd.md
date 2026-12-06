# ERD logis

Diagram dibagi per domain supaya dapat dibaca dalam Mermaid preview. Semua tabel di bawah menggunakan nama kanonik yang sama dengan data dictionary. Relasi auth.users adalah relasi lintas schema; authorization tidak diperoleh hanya dari kepemilikan akun.

## A. Organisasi dan akun
```mermaid
erDiagram
  CABINETS ||--o{ CABINET_PERIODS : spans
  CABINET_PERIODS ||--o{ ORG_UNITS : contains
  ORG_UNITS ||--o{ ORG_UNITS : parent_of
  PEOPLE ||--o| PERSON_PRIVATE : has
  PEOPLE ||--o{ MEMBERSHIPS : serves
  CABINET_PERIODS ||--o{ MEMBERSHIPS : includes
  ORG_UNITS ||--o{ MEMBERSHIPS : assigned_to
  POSITIONS ||--o{ MEMBERSHIPS : defines
  PEOPLE ||--o{ ACCOUNTS : owns
  CABINET_PERIODS ||--o{ ACCOUNTS : scoped_to
  ACCOUNTS ||--o{ ROLE_ASSIGNMENTS : granted
  ROLES ||--o{ ROLE_ASSIGNMENTS : names
  ROLES ||--o{ ROLE_PERMISSIONS : contains
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : maps
  MEMBERSHIPS o|--o{ ROLE_ASSIGNMENTS : basis
  ACCOUNTS ||--o{ AUDIT_LOGS : acts
  PEOPLE ||--o{ IDENTITY_REVIEWS : reviewed
  PDH_RULES ||--o{ MEMBER_CODES : version
  PEOPLE ||--o{ MEMBER_CODES : receives
```

`org_units` mencakup pengurus inti, DPP dan divisi, sehingga setiap penugasan punya unit periode yang valid. `role_assignments` boleh global hanya untuk role yang diizinkan, misalnya Super Admin; selain itu wajib periode. `accounts` menyimpan mapping ke auth.users, bukan password. Satu orang dapat mempunyai akun berbeda per periode (atau scope lama dinonaktifkan), username tetap unik global.

## B. CMS, kegiatan dan media
```mermaid
erDiagram
  CABINET_PERIODS ||--o{ CONTENT_ITEMS : owns
  ORG_UNITS o|--o{ CONTENT_ITEMS : scoped_to
  ACCOUNTS ||--o{ CONTENT_ITEMS : creates
  CONTENT_ITEMS ||--o{ CONTENT_REVISIONS : versions
  CONTENT_ITEMS ||--o{ APPROVAL_ACTIONS : reviews
  ACCOUNTS ||--o{ APPROVAL_ACTIONS : acts
  CONTENT_ITEMS ||--o| ARTICLES : subtype
  CONTENT_ITEMS ||--o| PROGRAMS : subtype
  CONTENT_ITEMS ||--o| EVENTS : subtype
  CONTENT_ITEMS ||--o| ALBUMS : subtype
  PROGRAMS o|--o{ EVENTS : realizes
  CONTENT_ITEMS ||--o{ CONTENT_MEDIA : attaches
  MEDIA_ASSETS ||--o{ CONTENT_MEDIA : used_by
  ALBUMS ||--o{ ALBUM_ITEMS : contains
  MEDIA_ASSETS ||--o{ ALBUM_ITEMS : shows
  CATEGORIES ||--o{ CONTENT_CATEGORIES : categorizes
  CONTENT_ITEMS ||--o{ CONTENT_CATEGORIES : tagged
```

`content_items.kind` menentukan tepat satu subtype sesuai jenis (article juga mencakup pengumuman dan peluang). `published_revision_id` menunjuk revision yang disetujui; revisi draft baru tidak otomatis mengubah tampilan publik. Revision snapshot memuat payload konten yang divalidasi, termasuk referensi media yang disetujui. Query publik tidak membaca draft subtype langsung.

## C. Layanan dan kemitraan
```mermaid
erDiagram
  CABINET_PERIODS ||--o{ PARTNERSHIP_APPLICATIONS : receives
  PARTNERSHIP_APPLICATIONS ||--o{ SERVICE_UPDATES : history
  PARTNERS ||--o{ PARTNERSHIPS : participates
  CABINET_PERIODS ||--o{ PARTNERSHIPS : owns
  EVENTS o|--o{ PARTNERSHIPS : event_scope
  PARTNERSHIP_APPLICATIONS o|--o{ PARTNERSHIPS : converted_to
  EVENTS ||--o{ EVENT_REGISTRATIONS : receives
  CABINET_PERIODS ||--o{ VOLUNTEER_OPENINGS : opens
  VOLUNTEER_OPENINGS ||--o{ VOLUNTEER_APPLICATIONS : receives
  CABINET_PERIODS ||--o{ LETTER_REQUESTS : handles
  INVENTORY_ITEMS ||--o{ INVENTORY_LOANS : lent
  CABINET_PERIODS ||--o{ INVENTORY_LOANS : manages
  CABINET_PERIODS ||--o{ ASPIRATION_RECEIPTS : scope
  CABINET_PERIODS o|--o{ CONTACT_MESSAGES : receives
```

`service_updates` menggunakan FK eksplisit ke satu jenis pengajuan (lihat dictionary; bukan pasangan type/id tanpa integritas). `aspiration_receipts` opsional untuk idempotensi, tidak menyimpan isi aspirasi atau identitas. Sheet privat berada di luar PostgreSQL. `site_settings`, `site_pages`, `faq_items`, `service_flags`, `import_batches` dan `import_rows` merupakan entitas pendukung.

## Invariant lintas tabel
1. Tepat satu kabinet dapat memiliki beberapa periode; maksimal satu periode aktif global.
2. Unit dan membership harus berada pada periode yang sama, menggunakan FK komposit.
3. Satu akun pengurus tidak dapat diberikan grant lintas periode tanpa akun/grant yang sah; role DPP tidak otomatis memiliki akses PII.
4. Periode yang diarsipkan tidak menerima mutasi normal; koreksi historis membutuhkan izin khusus dan alasan.
5. Periode/organisasi tidak dihapus cascade jika memiliki sejarah; gunakan RESTRICT dan status arsip.
6. Publik hanya membaca snapshot yang published, termasuk relasi media yang boleh tampil.
