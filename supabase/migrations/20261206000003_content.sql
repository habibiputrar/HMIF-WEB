-- 003 CMS, revision snapshot, subtype, kategori dan metadata media.
-- Kontrak: 02-data/02-data-dictionary.md, 05-portal/03-alur-bisnis-dan-state-machine.md
-- FK content_items.current_revision_id / published_revision_id ditambahkan di 006 (siklus).

-- ---------------------------------------------------------------------------
-- Media
-- ---------------------------------------------------------------------------
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  period_id uuid references public.cabinet_periods (id) on delete restrict,
  unit_id uuid,
  bucket text not null check (bucket in ('public-media', 'private-media')),
  object_key text not null check (object_key !~ '(^/|\.\.)'),
  mime text not null check (mime ~ '^[a-z]+/[a-z0-9.+-]+$'),
  byte_size bigint not null check (byte_size > 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text,
  caption text,
  credit text,
  source_url text,
  rights_state text not null default 'unknown' check (rights_state in ('unknown', 'pending', 'approved', 'rejected')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  uploaded_by uuid not null references public.accounts (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_assets_bucket_key unique (bucket, object_key),
  constraint media_assets_unit_period_fk
    foreign key (unit_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint media_assets_unit_needs_period check (unit_id is null or period_id is not null),
  -- Media publik wajib berizin dan berada di bucket publik.
  constraint media_assets_public_requires_rights check (
    visibility = 'private' or (rights_state = 'approved' and bucket = 'public-media')
  )
);

-- ---------------------------------------------------------------------------
-- Konten inti
-- ---------------------------------------------------------------------------
create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.cabinet_periods (id) on delete restrict,
  unit_id uuid,
  kind text not null check (kind in ('article', 'program', 'event', 'album')),
  slug text not null check (public.is_valid_slug(slug)),
  author_account_id uuid not null references public.accounts (id) on delete restrict,
  workflow_state text not null default 'draft' check (workflow_state in (
    'draft', 'submitted', 'checked', 'unit_approved', 'changes_requested', 'published', 'archived'
  )),
  current_revision_id uuid,
  published_revision_id uuid,
  published_at timestamptz,
  archived_at timestamptz,
  lock_version integer not null default 0 check (lock_version >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_items_kind_slug_key unique (kind, slug),
  -- Target FK subtype: memastikan subtype cocok dengan kind.
  constraint content_items_id_kind_key unique (id, kind),
  constraint content_items_id_period_key unique (id, period_id),
  constraint content_items_unit_period_fk
    foreign key (unit_id, period_id) references public.org_units (id, period_id) on delete restrict,
  constraint content_items_published_consistent check (
    (published_revision_id is null) = (published_at is null)
  )
);
comment on column public.content_items.workflow_state is
  'State revisi terkini. Status terbit publik ditentukan published_revision_id.';

create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items (id) on delete restrict,
  revision_no integer not null check (revision_no > 0),
  title text not null check (length(trim(title)) between 2 and 200),
  summary text,
  body_payload jsonb not null check (jsonb_typeof(body_payload) = 'object'),
  created_by uuid not null references public.accounts (id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint content_revisions_content_no_key unique (content_id, revision_no),
  constraint content_revisions_id_content_key unique (id, content_id)
);
comment on table public.content_revisions is 'Snapshot immutable; edit membuat revisi baru.';

create trigger content_revisions_immutable
  before update or delete on public.content_revisions
  for each row execute function public.prevent_mutation();

create table public.approval_actions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null,
  revision_id uuid not null,
  actor_id uuid not null references public.accounts (id) on delete restrict,
  action text not null check (action in (
    'submit', 'check', 'approve_unit', 'publish', 'request_changes', 'reopen', 'archive', 'unpublish'
  )),
  from_state text not null,
  to_state text not null,
  reason text,
  created_at timestamptz not null default now(),
  -- Revision harus milik content yang sama.
  constraint approval_actions_revision_fk
    foreign key (revision_id, content_id) references public.content_revisions (id, content_id) on delete restrict,
  constraint approval_actions_reason_required check (
    action not in ('request_changes', 'archive', 'unpublish') or length(trim(coalesce(reason, ''))) > 0
  )
);

create trigger approval_actions_append_only
  before update or delete on public.approval_actions
  for each row execute function public.prevent_mutation();

-- ---------------------------------------------------------------------------
-- Subtype. Kolom content_kind konstan + FK (content_id, content_kind)
-- menjamin satu subtype per kind.
-- ---------------------------------------------------------------------------
create table public.articles (
  content_id uuid primary key,
  content_kind text not null default 'article' check (content_kind = 'article'),
  article_type text not null check (article_type in ('news', 'article', 'announcement', 'opportunity')),
  category_hint text,
  seo_title text check (seo_title is null or length(seo_title) <= 70),
  seo_description text check (seo_description is null or length(seo_description) <= 200),
  constraint articles_content_fk
    foreign key (content_id, content_kind) references public.content_items (id, kind) on delete restrict
);

create table public.programs (
  content_id uuid primary key,
  content_kind text not null default 'program' check (content_kind = 'program'),
  planned_start date,
  planned_end date,
  operational_status text not null default 'draft_plan' check (operational_status in (
    'draft_plan', 'approved', 'planned', 'ongoing', 'completed', 'cancelled'
  )),
  cancel_reason text,
  pic_membership_id uuid references public.memberships (id) on delete restrict,
  constraint programs_content_fk
    foreign key (content_id, content_kind) references public.content_items (id, kind) on delete restrict,
  constraint programs_dates_check check (planned_start is null or planned_end is null or planned_start <= planned_end),
  constraint programs_cancel_reason check (operational_status <> 'cancelled' or length(trim(coalesce(cancel_reason, ''))) > 0)
);
comment on column public.programs.operational_status is
  'Status pelaksanaan, terpisah dari workflow publikasi. Rencana tidak berarti terlaksana.';

create table public.events (
  content_id uuid primary key,
  content_kind text not null default 'event' check (content_kind = 'event'),
  program_id uuid references public.programs (content_id) on delete restrict,
  start_at timestamptz,
  end_at timestamptz,
  venue text,
  is_cancelled boolean not null default false,
  registration_open_at timestamptz,
  registration_close_at timestamptz,
  capacity integer check (capacity is null or capacity > 0),
  registration_enabled boolean not null default false,
  constraint events_content_fk
    foreign key (content_id, content_kind) references public.content_items (id, kind) on delete restrict,
  constraint events_time_check check (start_at is null or end_at is null or end_at >= start_at),
  constraint events_registration_window_check check (
    registration_open_at is null or registration_close_at is null or registration_close_at > registration_open_at
  ),
  constraint events_registration_needs_window check (
    not registration_enabled or (registration_open_at is not null and registration_close_at is not null)
  )
);

create table public.albums (
  content_id uuid primary key,
  content_kind text not null default 'album' check (content_kind = 'album'),
  event_id uuid references public.events (content_id) on delete restrict,
  cover_asset_id uuid references public.media_assets (id) on delete restrict,
  constraint albums_content_fk
    foreign key (content_id, content_kind) references public.content_items (id, kind) on delete restrict
);

-- ---------------------------------------------------------------------------
-- Relasi snapshot: media dan kategori melekat pada revision, bukan content.
-- ---------------------------------------------------------------------------
create table public.content_media (
  content_id uuid not null,
  revision_id uuid not null,
  media_id uuid not null references public.media_assets (id) on delete restrict,
  purpose text not null check (purpose in ('cover', 'inline', 'attachment', 'og')),
  sort_order integer not null default 0,
  primary key (revision_id, media_id, purpose),
  constraint content_media_revision_fk
    foreign key (revision_id, content_id) references public.content_revisions (id, content_id) on delete restrict
);
create unique index content_media_single_cover on public.content_media (revision_id) where purpose = 'cover';

create table public.album_items (
  album_id uuid not null references public.albums (content_id) on delete restrict,
  revision_id uuid not null,
  media_id uuid not null references public.media_assets (id) on delete restrict,
  sort_order integer not null default 0,
  caption text,
  primary key (revision_id, media_id),
  constraint album_items_revision_fk
    foreign key (revision_id, album_id) references public.content_revisions (id, content_id) on delete restrict
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article', 'program', 'event', 'album', 'faq', 'aspiration')),
  name text not null,
  slug text not null check (public.is_valid_slug(slug)),
  created_at timestamptz not null default now(),
  constraint categories_kind_slug_key unique (kind, slug)
);

create table public.content_categories (
  revision_id uuid not null,
  content_id uuid not null,
  category_id uuid not null references public.categories (id) on delete restrict,
  primary key (revision_id, category_id),
  constraint content_categories_revision_fk
    foreign key (revision_id, content_id) references public.content_revisions (id, content_id) on delete restrict
);

create trigger media_assets_updated_at before update on public.media_assets
  for each row execute function public.set_updated_at();
create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();
