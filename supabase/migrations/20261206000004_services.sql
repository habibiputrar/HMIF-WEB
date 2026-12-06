-- 004 Layanan publik dan kemitraan. Semua tabel di sini privat.
-- Isi aspirasi TIDAK disimpan di sini (sumber otoritatif: Google Sheet privat).
-- Kontrak: 04-publik/05-kerja-sama-dan-layanan.md, 05-portal/03-alur-bisnis-dan-state-machine.md

-- Validasi email sederhana; validasi otoritatif tetap di server (Zod).
create or replace function public.is_plausible_email(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(value) <= 254
$$;

-- ---------------------------------------------------------------------------
-- Kemitraan
-- ---------------------------------------------------------------------------
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  official_name text not null check (length(trim(official_name)) between 2 and 200),
  website_url text check (website_url is null or website_url ~ '^https?://'),
  public_logo_asset_id uuid references public.media_assets (id) on delete restrict,
  public_description text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.partners is 'Identitas mitra. Logo pada poster tidak membuktikan sponsor.';

create table public.partnership_applications (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  event_id uuid references public.events (content_id) on delete restrict,
  kind text not null check (kind in (
    'sponsorship', 'media_partner', 'community_partner', 'academic_partner', 'other'
  )),
  organization_name text not null check (length(trim(organization_name)) between 2 and 200),
  pic_name text not null check (length(trim(pic_name)) between 2 and 160),
  email text not null check (public.is_plausible_email(email)),
  phone text check (phone is null or phone ~ '^[0-9+() -]{6,24}$'),
  proposal_asset_id uuid references public.media_assets (id) on delete restrict,
  description text not null check (length(trim(description)) between 10 and 5000),
  state text not null default 'submitted' check (state in (
    'submitted', 'reviewing', 'discussion', 'needs_revision', 'approved', 'rejected', 'withdrawn'
  )),
  assigned_account_id uuid references public.accounts (id) on delete restrict,
  receipt_hash text not null,
  idempotency_key uuid not null unique,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partnership_applications_id_period_key unique (id, period_id)
);
comment on table public.partnership_applications is 'Pengajuan, bukan kontrak. Privat.';

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  partner_id uuid not null references public.partners (id) on delete restrict,
  event_id uuid references public.events (content_id) on delete restrict,
  application_id uuid,
  kind text not null check (kind in (
    'sponsorship', 'media_partner', 'community_partner', 'academic_partner', 'collaboration', 'mou', 'other'
  )),
  starts_on date,
  ends_on date,
  state text not null default 'draft' check (state in ('draft', 'active', 'completed', 'cancelled')),
  public_approved_at timestamptz,
  public_summary text,
  evidence_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partnerships_application_period_fk
    foreign key (application_id, period_id) references public.partnership_applications (id, period_id) on delete restrict,
  constraint partnerships_dates_check check (starts_on is null or ends_on is null or starts_on <= ends_on)
);
comment on table public.partnerships is
  'Relasi melekat pada periode. Tampil publik hanya jika public_approved_at terisi.';

-- ---------------------------------------------------------------------------
-- Registrasi kegiatan dan volunteer
-- ---------------------------------------------------------------------------
create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (content_id) on delete restrict,
  applicant_name text not null check (length(trim(applicant_name)) between 2 and 160),
  contact text not null check (length(trim(contact)) between 4 and 254),
  answers_private jsonb not null default '{}'::jsonb check (jsonb_typeof(answers_private) = 'object'),
  state text not null default 'submitted' check (state in ('submitted', 'confirmed', 'waitlisted', 'cancelled')),
  receipt_hash text not null,
  idempotency_key uuid not null unique,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.volunteer_openings (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  unit_id uuid,
  event_id uuid references public.events (content_id) on delete restrict,
  slug text not null unique check (public.is_valid_slug(slug)),
  title text not null check (length(trim(title)) between 2 and 200),
  requirements text not null,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  capacity integer check (capacity is null or capacity > 0),
  state text not null default 'draft' check (state in ('draft', 'open', 'closed', 'archived')),
  form_schema jsonb not null default '{"fields": []}'::jsonb check (jsonb_typeof(form_schema) = 'object'),
  form_version integer not null default 1 check (form_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint volunteer_openings_unit_period_fk
    foreign key (unit_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint volunteer_openings_window_check check (closes_at > opens_at)
);

create table public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  opening_id uuid not null references public.volunteer_openings (id) on delete restrict,
  applicant_name text not null check (length(trim(applicant_name)) between 2 and 160),
  contact text not null check (length(trim(contact)) between 4 and 254),
  answers_private jsonb not null default '{}'::jsonb check (jsonb_typeof(answers_private) = 'object'),
  form_version integer not null check (form_version > 0),
  state text not null default 'submitted' check (state in ('submitted', 'screening', 'accepted', 'rejected', 'withdrawn')),
  receipt_hash text not null,
  idempotency_key uuid not null unique,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Surat, inventaris, kontak
-- ---------------------------------------------------------------------------
create table public.letter_requests (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  request_type text not null check (length(trim(request_type)) between 2 and 80),
  applicant_name text not null check (length(trim(applicant_name)) between 2 and 160),
  contact text not null check (length(trim(contact)) between 4 and 254),
  purpose text not null check (length(trim(purpose)) between 5 and 2000),
  input_asset_id uuid references public.media_assets (id) on delete restrict,
  output_asset_id uuid references public.media_assets (id) on delete restrict,
  state text not null default 'submitted' check (state in (
    'submitted', 'reviewing', 'approved', 'rejected', 'issued', 'closed'
  )),
  receipt_hash text not null,
  idempotency_key uuid not null unique,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint letter_requests_issued_needs_output check (state <> 'issued' or output_asset_id is not null)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  asset_tag text not null unique,
  quantity_total integer not null check (quantity_total >= 0),
  state text not null default 'available' check (state in ('available', 'maintenance', 'retired')),
  location_private text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.inventory_loans (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  item_id uuid not null references public.inventory_items (id) on delete restrict,
  borrower_name text not null check (length(trim(borrower_name)) between 2 and 160),
  contact text not null check (length(trim(contact)) between 4 and 254),
  quantity integer not null check (quantity > 0),
  start_at timestamptz not null,
  end_at timestamptz not null,
  state text not null default 'requested' check (state in (
    'requested', 'approved', 'rejected', 'borrowed', 'returned', 'closed'
  )),
  return_condition text,
  receipt_hash text not null,
  idempotency_key uuid not null unique,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_loans_time_check check (end_at > start_at)
);
comment on table public.inventory_loans is 'Overbooking dicegah RPC reservasi atomik (009).';

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  period_id uuid references public.cabinet_periods (id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 160),
  email text not null check (public.is_plausible_email(email)),
  subject text not null check (length(trim(subject)) between 2 and 200),
  body text not null check (length(trim(body)) between 5 and 5000),
  state text not null default 'received' check (state in ('received', 'assigned', 'answered', 'closed')),
  assigned_account_id uuid references public.accounts (id) on delete restrict,
  consent_at timestamptz not null,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Riwayat status layanan: FK eksplisit, tepat satu target.
-- ---------------------------------------------------------------------------
create table public.service_updates (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.partnership_applications (id) on delete restrict,
  registration_id uuid references public.event_registrations (id) on delete restrict,
  volunteer_application_id uuid references public.volunteer_applications (id) on delete restrict,
  letter_request_id uuid references public.letter_requests (id) on delete restrict,
  loan_id uuid references public.inventory_loans (id) on delete restrict,
  contact_message_id uuid references public.contact_messages (id) on delete restrict,
  actor_id uuid not null references public.accounts (id) on delete restrict,
  from_state text not null,
  to_state text not null,
  public_note text check (public_note is null or length(public_note) <= 1000),
  private_note text,
  created_at timestamptz not null default now(),
  constraint service_updates_exactly_one_target check (
    num_nonnulls(application_id, registration_id, volunteer_application_id,
                 letter_request_id, loan_id, contact_message_id) = 1
  )
);

create trigger service_updates_append_only
  before update or delete on public.service_updates
  for each row execute function public.prevent_mutation();

-- ---------------------------------------------------------------------------
-- Metadata teknis aspirasi (opsional, untuk idempotensi). Tanpa isi/identitas.
-- ---------------------------------------------------------------------------
create table public.aspiration_receipts (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  request_key_hash text not null unique,
  external_ticket_id text,
  delivery_state text not null default 'pending' check (delivery_state in ('pending', 'delivered', 'failed', 'unknown')),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
comment on table public.aspiration_receipts is
  'Hanya metadata pengiriman. Isi, identitas dan status aspirasi otoritatif di Sheet privat.';

create trigger partners_updated_at before update on public.partners
  for each row execute function public.set_updated_at();
create trigger partnership_applications_updated_at before update on public.partnership_applications
  for each row execute function public.set_updated_at();
create trigger partnerships_updated_at before update on public.partnerships
  for each row execute function public.set_updated_at();
create trigger event_registrations_updated_at before update on public.event_registrations
  for each row execute function public.set_updated_at();
create trigger volunteer_openings_updated_at before update on public.volunteer_openings
  for each row execute function public.set_updated_at();
create trigger volunteer_applications_updated_at before update on public.volunteer_applications
  for each row execute function public.set_updated_at();
create trigger letter_requests_updated_at before update on public.letter_requests
  for each row execute function public.set_updated_at();
create trigger inventory_items_updated_at before update on public.inventory_items
  for each row execute function public.set_updated_at();
create trigger inventory_loans_updated_at before update on public.inventory_loans
  for each row execute function public.set_updated_at();
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();
