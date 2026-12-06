-- 005 Konfigurasi situs, feature flag, audit, impor roster, review identitas, aturan PDH.
-- Kontrak: 02-data/02-data-dictionary.md, 02-data/04-impor-dan-provenance.md

-- ---------------------------------------------------------------------------
-- Konfigurasi situs (singleton)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null default 'site' unique check (singleton_key = 'site'),
  logo_asset_id uuid references public.media_assets (id) on delete restrict,
  hero_desktop_asset_id uuid references public.media_assets (id) on delete restrict,
  hero_mobile_asset_id uuid references public.media_assets (id) on delete restrict,
  -- {"x": 0..100, "y": 0..100}
  hero_focal_point jsonb check (
    hero_focal_point is null or (
      jsonb_typeof(hero_focal_point -> 'x') = 'number'
      and jsonb_typeof(hero_focal_point -> 'y') = 'number'
      and (hero_focal_point ->> 'x')::numeric between 0 and 100
      and (hero_focal_point ->> 'y')::numeric between 0 and 100
    )
  ),
  overlay_strength numeric(3, 2) check (overlay_strength is null or overlay_strength between 0 and 1),
  public_contacts jsonb not null default '{}'::jsonb check (jsonb_typeof(public_contacts) = 'object'),
  theme_defaults jsonb not null default '{"mode": "system"}'::jsonb check (jsonb_typeof(theme_defaults) = 'object'),
  home_sections jsonb not null default '[]'::jsonb check (jsonb_typeof(home_sections) = 'array'),
  updated_by uuid references public.accounts (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.site_settings is 'Satu row. Publik hanya membaca field whitelist. Tanpa secret.';

create table public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (public.is_valid_slug(slug)),
  title text not null,
  draft_body jsonb not null default '{}'::jsonb check (jsonb_typeof(draft_body) = 'object'),
  published_body jsonb check (published_body is null or jsonb_typeof(published_body) = 'object'),
  published_at timestamptz,
  updated_by uuid not null references public.accounts (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_pages_published_consistent check ((published_body is null) = (published_at is null))
);

create table public.faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null check (length(trim(question)) between 5 and 300),
  answer text not null,
  category text not null,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  enabled boolean not null default false,
  updated_by uuid references public.accounts (id) on delete restrict,
  reason text,
  updated_at timestamptz not null default now()
);
comment on table public.service_flags is 'Dibaca UI dan server. Server tetap menolak submit saat disabled.';

-- ---------------------------------------------------------------------------
-- Audit (append-only, tanpa token/password/isi laporan)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_account_id uuid references public.accounts (id) on delete restrict,
  action text not null check (action ~ '^[a-z]+(_[a-z]+)*\.[a-z]+(_[a-z]+)*$'),
  entity_type text not null,
  entity_id uuid,
  period_id uuid references public.cabinet_periods (id) on delete restrict,
  request_id text not null,
  changes_redacted jsonb not null default '{}'::jsonb check (jsonb_typeof(changes_redacted) = 'object'),
  created_at timestamptz not null default now()
);

create trigger audit_logs_append_only
  before update or delete on public.audit_logs
  for each row execute function public.prevent_mutation();

-- ---------------------------------------------------------------------------
-- Impor roster privat
-- ---------------------------------------------------------------------------
create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  checksum text not null check (checksum ~ '^[a-f0-9]{64}$'),
  status text not null default 'staged' check (status in ('staged', 'reviewing', 'committed', 'cancelled')),
  created_by uuid not null references public.accounts (id) on delete restrict,
  summary jsonb not null default '{}'::jsonb check (jsonb_typeof(summary) = 'object'),
  created_at timestamptz not null default now(),
  committed_at timestamptz,
  constraint import_batches_committed_consistent check ((status = 'committed') = (committed_at is not null))
);
comment on column public.import_batches.summary is 'Ringkasan hitungan. Tidak boleh berisi NIM.';
create unique index import_batches_committed_checksum_key
  on public.import_batches (source_name, checksum) where status = 'committed';

create table public.import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches (id) on delete cascade,
  row_number integer not null check (row_number > 0),
  sheet_name text,
  payload_private jsonb not null check (jsonb_typeof(payload_private) = 'object'),
  state text not null default 'pending' check (state in (
    'pending', 'valid', 'skipped_identical', 'conflict', 'resolved', 'committed', 'rejected'
  )),
  resolved_person_id uuid references public.people (id) on delete restrict,
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint import_rows_batch_row_key unique (batch_id, sheet_name, row_number)
);
comment on table public.import_rows is 'Staging PII; retensi terbatas, hapus setelah batch selesai.';

create table public.identity_reviews (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references public.people (id) on delete restrict,
  import_row_id uuid references public.import_rows (id) on delete set null,
  reason text not null check (reason in (
    'nim_conflict', 'name_mismatch', 'possible_duplicate', 'missing_nim', 'period_unresolved', 'other'
  )),
  state text not null default 'open' check (state in ('open', 'resolved', 'dismissed')),
  reviewed_by uuid references public.accounts (id) on delete restrict,
  resolved_at timestamptz,
  decision jsonb check (decision is null or jsonb_typeof(decision) = 'object'),
  created_at timestamptz not null default now(),
  constraint identity_reviews_resolution_consistent check (
    (state = 'open') = (resolved_at is null)
  )
);

-- ---------------------------------------------------------------------------
-- Kode anggota PDH. Mapping angkatan wajib disahkan; kode nullable sampai itu.
-- ---------------------------------------------------------------------------
create table public.pdh_rules (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique check (version > 0),
  prefix text not null default 'IF' check (prefix ~ '^[A-Z]{2,4}$'),
  faculty_roman text not null check (faculty_roman ~ '^[IVXLC]+$'),
  department_roman text not null check (department_roman ~ '^[IVXLC]+$'),
  -- Mis. {"2021": 3}; bentuk final mengikuti aturan tertulis HMIF.
  cohort_mapping jsonb not null check (jsonb_typeof(cohort_mapping) = 'object'),
  approved_by uuid references public.accounts (id) on delete restrict,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint pdh_rules_approval_consistent check ((approved_by is null) = (approved_at is null))
);

create table public.member_codes (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete restrict,
  rule_id uuid not null references public.pdh_rules (id) on delete restrict,
  code text not null unique check (code ~ '^[A-Z]{2,4}\.[IVXLC]+\.[IVXLC]+\.[0-9]{1,2}\.[0-9]{4}$'),
  is_current boolean not null default true,
  issued_at timestamptz not null default now(),
  issued_by uuid not null references public.accounts (id) on delete restrict
);
comment on table public.member_codes is 'Kode memuat 4 digit NIM: privat secara default.';
create unique index member_codes_one_current on public.member_codes (person_id) where is_current;

-- Aturan PDH immutable setelah dipakai untuk menerbitkan kode.
create or replace function public.guard_pdh_rule_in_use()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.member_codes mc where mc.rule_id = old.id) then
    raise exception 'Aturan PDH versi % sudah dipakai dan tidak dapat diubah', old.version
      using errcode = 'restrict_violation';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger pdh_rules_immutable_when_used
  before update or delete on public.pdh_rules
  for each row execute function public.guard_pdh_rule_in_use();

-- Kode hanya boleh diterbitkan dari aturan yang sudah disahkan.
create or replace function public.guard_member_code_rule()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.pdh_rules r where r.id = new.rule_id and r.approved_at is not null
  ) then
    raise exception 'Aturan PDH belum disahkan' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger member_codes_rule_approved
  before insert or update of rule_id on public.member_codes
  for each row execute function public.guard_member_code_rule();

create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();
create trigger site_pages_updated_at before update on public.site_pages
  for each row execute function public.set_updated_at();
create trigger faq_items_updated_at before update on public.faq_items
  for each row execute function public.set_updated_at();
create trigger service_flags_updated_at before update on public.service_flags
  for each row execute function public.set_updated_at();
create trigger import_rows_updated_at before update on public.import_rows
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Kunci sementara sampai 007: RLS aktif di semua tabel public dan
-- anon/authenticated tidak punya grant apa pun. Akses publik dibuka
-- secara eksplisit di migration 007.
-- ---------------------------------------------------------------------------
do $$
declare
  t record;
begin
  for t in
    select c.relname from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('alter table public.%I enable row level security', t.relname);
    execute format('revoke all on table public.%I from anon, authenticated', t.relname);
  end loop;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
