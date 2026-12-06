# Arsitektur sistem

## Teknologi (keputusan rancangan)
Next.js App Router + TypeScript, Tailwind CSS, shadcn/ui dan Radix untuk primitives interaktif, Lucide, next-themes, Motion for React, Zod, React Hook Form; Supabase PostgreSQL, Auth dan Storage; Apps Script/Sheets khusus aspirasi; Cloudflare Turnstile untuk form publik; GitHub; deployment Vercel atau Netlify. Pin versi kompatibel dalam lockfile ketika implementasi. Jangan hardcode versi tanpa mengecek repositori dan dokumentasi provider yang berlaku.

```mermaid
flowchart LR
  U[Pengunjung] --> CDN[CDN dan Next.js]
  A[Pengurus] --> CDN
  CDN --> SSR[Server components dan route handlers]
  SSR --> AUTH[Supabase Auth]
  SSR --> DB[(PostgreSQL dengan RLS)]
  SSR --> ST[(Supabase Storage)]
  SSR --> TS[Turnstile siteverify]
  SSR --> GS[Apps Script endpoint bertanda tangan]
  GS --> SHEET[(Google Sheet privat)]
  SSR --> MAIL[Email opsional]
  SSR --> OBS[Log dan monitoring terbatas]
```

## Boundary tanggung jawab
- Browser: rendering, tema, interaksi, validasi awal. Tidak memegang service role key, secret Turnstile atau Apps Script.
- Next.js server: session verification, validasi otoritatif, rate limiting, mapping username, orkestrasi transaksi dan integrasi eksternal. Route publik mengembalikan DTO yang sudah dipilih kolomnya.
- PostgreSQL: sumber otoritatif organisasi, CMS, workflow, layanan selain isi aspirasi, constraint dan RLS. Mutasi banyak tabel melalui transaksi/RPC dengan otorisasi.
- Auth: password hashing dan token oleh Supabase; tidak membuat tabel password sendiri.
- Storage: media publik terverifikasi dan lampiran privat dalam bucket berbeda.
- Sheets: isi aspirasi, status, tindak lanjut. Tidak ada replikasi isi sensitif ke log atau DB publik.

## Struktur repo yang diusulkan
```text
hmif-web/
  src/app/(public)/
  src/app/(portal)/portal/
  src/app/api/v1/
  src/components/{layout,ui,editorial,motion}/
  src/features/{organization,content,services,auth,admin}/
  src/lib/{supabase,auth,validation,integrations,security}/
  src/types/database.ts
  public/assets/logos/hmif/hmif-primary.png
  public/assets/images/hero/
  supabase/migrations/
  supabase/seed.sql
  scripts/{import-roster,bootstrap-admin,verify-data}.ts
  tests/{unit,integration,e2e}/
  docs/
  private-data/       # gitignored, tidak di public/
  .env.example
```

## Rendering dan cache
Publik: server rendering dengan cache/revalidation untuk konten terbit, halaman detail menggunakan slug stabil. Preview draft dan portal selalu privat, no-store, jangan menggunakan shared cache. Setelah publish atau penggantian periode, invalidasi tag `site`, `active-period`, `cabinet:{slug}`, `content:{slug}` yang relevan setelah transaksi commit. Respons pengajuan dan status pribadi `Cache-Control: no-store`. Jangan memindahkan seluruh halaman ke client hanya untuk animasi.

## Ketahanan
Timeout eksternal, retry terbatas hanya operasi yang idempotent, correlation ID tanpa PII, pesan error Bahasa Indonesia. Ketika Sheets/Supabase gagal, form tetap menyimpan input pada state browser yang sementara (jangan localStorage untuk aspirasi sensitif), tidak memberikan success palsu. Halaman publik yang telah di-cache dapat tetap tampil jika backend sementara gagal; jangan cache data pribadi.
