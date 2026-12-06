# hmif-web

Website dan portal pengurus HMIF Universitas Andalas.
Fondasi aplikasi, database, dan pengujian disimpan di repository ini.

## Stack

Next.js (App Router) + TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, RLS), Zod.
Aspirasi memakai Google Sheets lewat Apps Script. Versi dikunci di `package-lock.json`.

## Menjalankan lokal

Butuh Node.js 22+ dan Docker (untuk Supabase lokal).

```bash
npm install
cp .env.example .env.local    # isi key dari `npx supabase status`
npm run db:start              # Supabase lokal
npm run dev
```

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server development |
| `npm run lint` / `npm run typecheck` | pemeriksaan kode |
| `npm run build` | build produksi |
| `npm run check` | lint + typecheck + build |
| `npm run db:reset` | reset database **lokal** dan jalankan ulang migration + seed |
| `npm run db:types` | generate `src/types/database.ts` dari schema lokal |
| `npm test` | unit test (Vitest) |
| `npm run import:roster -- --file <xlsx>` | pratinjau impor pengurus; tambah `--commit --actor <username>` untuk menulis |
| `npm run test:db` | migration + uji SQL di PostgreSQL lokal disposable (`PGHOST`, `PGPORT`) |

`db:reset` hanya untuk database lokal. Jangan pernah reset database remote.

## Data privat

- `private-data/` di-gitignore. Spreadsheet NIM, SK dan bahan internal disimpan di sana.
- NIM, kode PDH, dan secret tidak boleh masuk file publik, `supabase/seed.sql`, log, atau commit.
- Data pengurus masuk lewat script impor, bukan seed.

## Impor pengurus

Konfigurasi nama kabinet dan periode tidak disertakan di repository publik. Siapkan pemetaan lokal privat sebelum memakai script impor.

1. Simpan spreadsheet di `private-data/`.
2. Pratinjau (tanpa database): `npm run import:roster -- --file "private-data/<file>.xlsx"`.
   Laporan tanpa NIM penuh tersimpan di `private-data/import-output/`.
3. Commit: isi `DATABASE_URL` di `.env.local`, lalu jalankan dengan `--commit --actor <username petugas identitas>`.
   Target non-lokal wajib `--allow-remote`. Satu transaksi; gagal = tidak ada yang tersimpan.
4. Hasil impor belum tampil publik: admin menerbitkan periode arsip dan mengatur `public_visible` di portal.
5. Ejaan nama bisa ditetapkan lewat `private-data/import-decisions.json`: `{"names": {"<nim>": "Nama Resmi"}}`.

## Struktur

```
src/app/(public)/        halaman publik
src/app/(portal)/portal/ portal pengurus
src/app/api/v1/          route handler
src/components/          layout, ui, editorial, motion
src/features/            organization, content, services, auth, admin
src/lib/                 supabase, auth, validation, integrations, security, env
supabase/migrations/     migration SQL
scripts/                 import-roster, bootstrap-admin, verify-data
tests/                   unit, integration, e2e
```
