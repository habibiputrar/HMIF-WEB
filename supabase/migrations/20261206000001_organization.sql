-- 001 Organisasi: kabinet, periode, unit, jabatan, orang, identitas privat, penugasan.
-- Struktur organisasi untuk periode kabinet dan penugasan pengurus.
-- FK people.photo_asset_id -> media_assets ditambahkan di 006 (siklus).

-- ---------------------------------------------------------------------------
-- Secure by default: tabel baru di schema public tidak otomatis terbuka
-- untuk anon/authenticated. Grant eksplisit diberikan di migration 007.
-- ---------------------------------------------------------------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helper umum
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Dipakai tabel append-only (audit, approval, riwayat layanan, revisi).
create or replace function public.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Tabel % bersifat append-only', tg_table_name
    using errcode = 'restrict_violation';
end;
$$;

-- Slug: huruf kecil, angka, tanda hubung tunggal.
create or replace function public.is_valid_slug(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 120
$$;

-- ---------------------------------------------------------------------------
-- Kabinet dan periode
-- ---------------------------------------------------------------------------
create table public.cabinets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (public.is_valid_slug(slug)),
  description text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.cabinets is 'Kabinet HMIF. Tidak ada logo kabinet (keputusan pengguna).';

create table public.cabinet_periods (
  id uuid primary key default gen_random_uuid(),
  cabinet_id uuid not null references public.cabinets (id) on delete restrict,
  label text not null check (length(trim(label)) between 4 and 40),
  slug text not null unique check (public.is_valid_slug(slug)),
  starts_on date,
  ends_on date,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  vision text,
  mission text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cabinet_periods_dates_check check (starts_on is null or ends_on is null or starts_on <= ends_on)
);
comment on table public.cabinet_periods is
  'Satu kabinet dapat punya beberapa periode (mis. Boedi Oetomo). Maksimal satu active (index di 006).';

-- ---------------------------------------------------------------------------
-- Unit organisasi per periode (pengurus inti, DPP, divisi)
-- ---------------------------------------------------------------------------
create table public.org_units (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  parent_id uuid,
  kind text not null check (kind in ('core', 'dpp', 'division')),
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null check (public.is_valid_slug(slug)),
  description text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint org_units_period_slug_key unique (period_id, slug),
  constraint unit_id_period_unique unique (id, period_id),
  -- Parent wajib berada pada periode yang sama.
  constraint org_units_parent_same_period_fk
    foreign key (parent_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint org_units_not_self_parent check (parent_id is null or parent_id <> id)
);
comment on column public.org_units.name is 'Nama resmi sesuai periode; nama historis tidak diganti (PR tetap PR).';

-- ---------------------------------------------------------------------------
-- Jabatan kanonik. Label historis disimpan di memberships.historical_title.
-- ---------------------------------------------------------------------------
create table public.positions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  display_rank integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orang (data publik-able) dan identitas privat (NIM) dipisah.
-- ---------------------------------------------------------------------------
create table public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) between 2 and 160),
  public_slug text not null unique check (public.is_valid_slug(public_slug)),
  photo_asset_id uuid,
  public_visible boolean not null default false,
  display_bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.people is 'Tidak menyimpan NIM. Foto nullable sampai diunggah petugas.';
comment on column public.people.public_slug is 'Stabil; tidak mengandung NIM. Perubahan nama tidak mengubah slug.';

create table public.person_private (
  person_id uuid primary key references public.people (id) on delete restrict,
  nim text check (nim is null or nim ~ '^[0-9]{8,15}$'),
  cohort_number smallint check (cohort_number is null or cohort_number between 1 and 99),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pddikti_matched', 'verified', 'needs_review', 'not_found')),
  source_url text,
  source_name text,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.person_private is
  'PII. Hanya petugas identity.manage. NIM selalu text, tidak pernah numerik.';
comment on column public.person_private.cohort_number is
  'Nomor angkatan PDH. Null sampai aturan mapping disahkan; jangan ditebak dari tahun.';

-- NIM unik hanya bila terisi (konflik diselesaikan lewat identity_reviews).
create unique index person_private_nim_key on public.person_private (nim) where nim is not null;

-- ---------------------------------------------------------------------------
-- Penugasan: satu orang dapat punya banyak membership lintas periode.
-- ---------------------------------------------------------------------------
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete restrict,
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  unit_id uuid not null,
  position_id uuid not null references public.positions (id) on delete restrict,
  historical_title text not null check (length(trim(historical_title)) between 2 and 120),
  sort_order integer not null default 0,
  status text not null default 'active' check (status in ('active', 'ended', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Unit harus milik periode yang sama.
  constraint membership_unit_period_fk
    foreign key (unit_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint memberships_person_period_unit_position_key
    unique (person_id, period_id, unit_id, position_id),
  -- Dipakai FK komposit dari role_assignments.
  constraint memberships_id_period_key unique (id, period_id)
);
comment on column public.memberships.historical_title is
  'Label jabatan persis seperti sumber (mis. "Ketua Divisi", "Sekretaris Bendahara").';

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger cabinets_updated_at before update on public.cabinets
  for each row execute function public.set_updated_at();
create trigger cabinet_periods_updated_at before update on public.cabinet_periods
  for each row execute function public.set_updated_at();
create trigger org_units_updated_at before update on public.org_units
  for each row execute function public.set_updated_at();
create trigger positions_updated_at before update on public.positions
  for each row execute function public.set_updated_at();
create trigger people_updated_at before update on public.people
  for each row execute function public.set_updated_at();
create trigger person_private_updated_at before update on public.person_private
  for each row execute function public.set_updated_at();
create trigger memberships_updated_at before update on public.memberships
  for each row execute function public.set_updated_at();
