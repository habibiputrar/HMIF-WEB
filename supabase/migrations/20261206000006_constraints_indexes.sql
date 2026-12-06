-- 006 FK siklus, invariant lintas tabel, dan index.
-- Kontrak: 02-data/01-erd.md (invariant), 02-data/02-data-dictionary.md (indeks)

-- ---------------------------------------------------------------------------
-- FK yang tertunda karena siklus antar migration
-- ---------------------------------------------------------------------------
alter table public.people
  add constraint people_photo_asset_fk
  foreign key (photo_asset_id) references public.media_assets (id) on delete restrict;

-- Pointer revisi harus menunjuk revisi milik konten yang sama.
alter table public.content_items
  add constraint content_items_current_revision_fk
  foreign key (current_revision_id, id) references public.content_revisions (id, content_id) on delete restrict;
alter table public.content_items
  add constraint content_items_published_revision_fk
  foreign key (published_revision_id, id) references public.content_revisions (id, content_id) on delete restrict;

-- ---------------------------------------------------------------------------
-- Invariant 1: maksimal satu periode aktif global
-- ---------------------------------------------------------------------------
create unique index only_one_active_period on public.cabinet_periods ((1)) where status = 'active';

-- Grant aktif unik per akun/role/scope.
create unique index role_assignments_active_unique on public.role_assignments (
  account_id, role_id,
  coalesce(period_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(unit_id, '00000000-0000-0000-0000-000000000000'::uuid)
) where revoked_at is null;

-- ---------------------------------------------------------------------------
-- Invariant 4: periode arsip tidak menerima mutasi normal.
-- Koreksi historis: transaksi server menyetel hmif.archive_correction = 'on'
-- setelah memeriksa izin content.correct_archive / organization.manage.
-- ---------------------------------------------------------------------------
create or replace function public.guard_archived_period()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_period uuid;
  v_status text;
begin
  if coalesce(current_setting('hmif.archive_correction', true), '') = 'on' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  v_period := case when tg_op = 'DELETE' then old.period_id else new.period_id end;
  select p.status into v_status from public.cabinet_periods p where p.id = v_period;
  if v_status = 'archived' then
    raise exception 'Periode diarsipkan; koreksi membutuhkan izin khusus dan alasan'
      using errcode = 'restrict_violation';
  end if;

  if tg_op = 'UPDATE' and old.period_id <> new.period_id then
    select p.status into v_status from public.cabinet_periods p where p.id = old.period_id;
    if v_status = 'archived' then
      raise exception 'Data periode arsip tidak dapat dipindahkan' using errcode = 'restrict_violation';
    end if;
  end if;

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger org_units_archived_guard
  before insert or update or delete on public.org_units
  for each row execute function public.guard_archived_period();
create trigger memberships_archived_guard
  before insert or update or delete on public.memberships
  for each row execute function public.guard_archived_period();
create trigger content_items_archived_guard
  before insert or update or delete on public.content_items
  for each row execute function public.guard_archived_period();

-- ---------------------------------------------------------------------------
-- Scope lintas tabel yang tidak bisa diekspresikan FK biasa
-- ---------------------------------------------------------------------------
create or replace function public.guard_program_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.pic_membership_id is not null and not exists (
    select 1
    from public.memberships m
    join public.content_items c on c.id = new.content_id
    where m.id = new.pic_membership_id and m.period_id = c.period_id
  ) then
    raise exception 'PIC harus pengurus pada periode yang sama' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger programs_scope_check
  before insert or update of pic_membership_id on public.programs
  for each row execute function public.guard_program_scope();

create or replace function public.guard_event_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.program_id is not null and not exists (
    select 1
    from public.content_items e
    join public.content_items p on p.id = new.program_id
    where e.id = new.content_id and e.period_id = p.period_id
  ) then
    raise exception 'Program dan kegiatan harus pada periode yang sama' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger events_scope_check
  before insert or update of program_id on public.events
  for each row execute function public.guard_event_scope();

create or replace function public.guard_album_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_id is not null and not exists (
    select 1
    from public.content_items a
    join public.content_items e on e.id = new.event_id
    where a.id = new.content_id and a.period_id = e.period_id
  ) then
    raise exception 'Album dan kegiatan harus pada periode yang sama' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger albums_scope_check
  before insert or update of event_id on public.albums
  for each row execute function public.guard_album_scope();

-- Event pada pengajuan/kemitraan/lowongan harus milik periode yang sama.
create or replace function public.guard_event_period()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_id is not null and not exists (
    select 1 from public.content_items c where c.id = new.event_id and c.period_id = new.period_id
  ) then
    raise exception 'Kegiatan harus pada periode yang sama' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger partnership_applications_event_scope
  before insert or update of event_id, period_id on public.partnership_applications
  for each row execute function public.guard_event_period();
create trigger partnerships_event_scope
  before insert or update of event_id, period_id on public.partnerships
  for each row execute function public.guard_event_period();
create trigger volunteer_openings_event_scope
  before insert or update of event_id, period_id on public.volunteer_openings
  for each row execute function public.guard_event_period();

-- Media pada album_items harus berizin.
create or replace function public.guard_album_item_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.media_assets m where m.id = new.media_id and m.rights_state = 'approved'
  ) then
    raise exception 'Media album harus berizin' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger album_items_media_rights
  before insert or update of media_id on public.album_items
  for each row execute function public.guard_album_item_media();

-- ---------------------------------------------------------------------------
-- Index (FK yang sering dipakai dan filter utama)
-- ---------------------------------------------------------------------------
create index cabinet_periods_cabinet_idx on public.cabinet_periods (cabinet_id);
create index org_units_parent_idx on public.org_units (parent_id) where parent_id is not null;
create index memberships_period_unit_sort_idx on public.memberships (period_id, unit_id, sort_order);
create index memberships_person_idx on public.memberships (person_id);
create index memberships_position_idx on public.memberships (position_id);

create index accounts_person_idx on public.accounts (person_id) where person_id is not null;
create index accounts_period_idx on public.accounts (period_id) where period_id is not null;
create index role_assignments_account_period_active_idx
  on public.role_assignments (account_id, period_id) where revoked_at is null;
create index role_assignments_role_idx on public.role_assignments (role_id);
create index role_permissions_permission_idx on public.role_permissions (permission_id);

create index content_items_period_kind_published_idx
  on public.content_items (period_id, kind, published_at desc);
create index content_items_unit_idx on public.content_items (unit_id) where unit_id is not null;
create index content_items_author_idx on public.content_items (author_account_id);
create index content_items_state_idx on public.content_items (period_id, workflow_state);
create index approval_actions_content_idx on public.approval_actions (content_id, created_at desc);
create index content_media_media_idx on public.content_media (media_id);
create index album_items_album_idx on public.album_items (album_id);
create index album_items_media_idx on public.album_items (media_id);
create index content_categories_category_idx on public.content_categories (category_id);
create index events_start_idx on public.events (start_at);
create index events_program_idx on public.events (program_id) where program_id is not null;
create index media_assets_period_idx on public.media_assets (period_id, created_at desc);
create index media_assets_uploader_idx on public.media_assets (uploaded_by);

create index partnership_applications_period_state_idx on public.partnership_applications (period_id, state);
create index partnerships_period_idx on public.partnerships (period_id, state);
create index partnerships_partner_idx on public.partnerships (partner_id);
create index event_registrations_event_idx on public.event_registrations (event_id, state);
create index volunteer_openings_period_idx on public.volunteer_openings (period_id, state);
create index volunteer_applications_opening_idx on public.volunteer_applications (opening_id, state);
create index letter_requests_period_state_idx on public.letter_requests (period_id, state);
create index inventory_loans_item_time_idx on public.inventory_loans (item_id, start_at, end_at);
create index contact_messages_state_idx on public.contact_messages (state, created_at desc);
create index service_updates_application_idx on public.service_updates (application_id) where application_id is not null;
create index service_updates_registration_idx on public.service_updates (registration_id) where registration_id is not null;
create index service_updates_volunteer_idx on public.service_updates (volunteer_application_id) where volunteer_application_id is not null;
create index service_updates_letter_idx on public.service_updates (letter_request_id) where letter_request_id is not null;
create index service_updates_loan_idx on public.service_updates (loan_id) where loan_id is not null;
create index service_updates_contact_idx on public.service_updates (contact_message_id) where contact_message_id is not null;

create index audit_logs_period_created_idx on public.audit_logs (period_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_account_id, created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index identity_reviews_open_idx on public.identity_reviews (state, created_at) where state = 'open';
create index identity_reviews_person_idx on public.identity_reviews (person_id) where person_id is not null;
create index member_codes_rule_idx on public.member_codes (rule_id);
create index faq_items_published_idx on public.faq_items (category, sort_order) where published;
