-- 007 Helper izin, RLS policy dan grant.
-- Prinsip:
--   * anon hanya membaca data terbit, melalui grant per kolom + policy baris.
--   * authenticated = akun internal (signup publik mati). Baris dibatasi has_permission.
--   * Mutasi CMS, aktivasi periode dan approval lewat RPC (009), bukan update tabel langsung.
--   * service_role melewati RLS; hanya dipakai jalur server terisolasi.
-- Kontrak: 02-data/03-migration-dan-rls.md, 05-portal/01-auth-dan-rbac.md

-- ---------------------------------------------------------------------------
-- Schema privat untuk helper (tidak diekspos Data API).
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.current_account_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.id
  from public.accounts a
  where a.auth_user_id = auth.uid()
    and a.status = 'active'
$$;

create or replace function private.active_period_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.cabinet_periods p where p.status = 'active'
$$;

-- Inti otorisasi. Grant global hanya dari role allow_global; grant berscope hanya
-- berlaku pada periode aktif (grant periode lama otomatis tidak berlaku).
-- p_period null  -> hanya grant global yang memenuhi.
-- p_unit null    -> hanya grant tingkat periode (unit_id null) yang memenuhi.
create or replace function private.has_permission(
  p_permission text,
  p_period uuid default null,
  p_unit uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.accounts a
    join public.role_assignments ra on ra.account_id = a.id and ra.revoked_at is null
    join public.roles r on r.id = ra.role_id
    join public.role_permissions rp on rp.role_id = r.id
    join public.permissions pm on pm.id = rp.permission_id and pm.key = p_permission
    left join public.cabinet_periods gp on gp.id = ra.period_id
    left join public.memberships m on m.id = ra.membership_id
    where a.auth_user_id = auth.uid()
      and a.status = 'active'
      and not a.must_change_password
      and (ra.membership_id is null or m.status = 'active')
      and (
        (ra.period_id is null and r.allow_global)
        or (
          ra.period_id is not null
          and ra.period_id = p_period
          and gp.status = 'active'
          and (ra.unit_id is null or ra.unit_id = p_unit)
        )
      )
  )
$$;

-- Untuk daftar portal: punya izin pada periode tertentu di unit mana pun.
create or replace function private.has_permission_in_period(p_permission text, p_period uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.accounts a
    join public.role_assignments ra on ra.account_id = a.id and ra.revoked_at is null
    join public.roles r on r.id = ra.role_id
    join public.role_permissions rp on rp.role_id = r.id
    join public.permissions pm on pm.id = rp.permission_id and pm.key = p_permission
    left join public.cabinet_periods gp on gp.id = ra.period_id
    left join public.memberships m on m.id = ra.membership_id
    where a.auth_user_id = auth.uid()
      and a.status = 'active'
      and not a.must_change_password
      and (ra.membership_id is null or m.status = 'active')
      and (
        (ra.period_id is null and r.allow_global)
        or (ra.period_id = p_period and gp.status = 'active')
      )
  )
$$;

create or replace function private.service_enabled(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select f.enabled from public.service_flags f where f.key = p_key), false)
$$;

create or replace function private.period_is_public(p_period uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cabinet_periods p
    where p.id = p_period and p.published_at is not null and p.status in ('active', 'archived')
  )
$$;

create or replace function private.content_is_public(p_content uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.content_items c
    where c.id = p_content
      and c.published_revision_id is not null
      and c.archived_at is null
      and private.period_is_public(c.period_id)
  )
$$;

create or replace function private.revision_is_public(p_revision uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.content_items c
    where c.published_revision_id = p_revision
      and c.archived_at is null
      and private.period_is_public(c.period_id)
  )
$$;

-- Dipisah ke helper agar policy people <-> memberships tidak saling rekursi.
create or replace function private.person_is_public(p_person uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.people pe
    join public.memberships m on m.person_id = pe.id
    where pe.id = p_person
      and pe.public_visible
      and m.status <> 'revoked'
      and private.period_is_public(m.period_id)
  )
$$;

-- Konten yang boleh dibaca staf di portal (draft, revisi, riwayat approval).
create or replace function private.can_view_content(p_content uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.content_items c
    where c.id = p_content
      and (
        c.author_account_id = private.current_account_id()
        or private.has_permission('content.edit_unit', c.period_id, c.unit_id)
        or private.has_permission('content.check', c.period_id, c.unit_id)
        or private.has_permission('content.approve_unit', c.period_id, c.unit_id)
        or private.has_permission('content.publish', c.period_id, null)
        or private.has_permission('content.correct_archive', null, null)
      )
  )
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated, service_role;

-- Fungsi yang dipakai CHECK constraint perlu bisa dieksekusi role penulis.
grant execute on function public.is_valid_slug(text) to anon, authenticated, service_role;
grant execute on function public.is_plausible_email(text) to anon, authenticated, service_role;

-- ===========================================================================
-- GRANT
-- ===========================================================================
-- service_role: akses penuh (melewati RLS) untuk jalur server terisolasi.
grant select, insert, update, delete on all tables in schema public to service_role;

-- authenticated: baca semua tabel, baris dibatasi RLS.
grant select on all tables in schema public to authenticated;

-- anon: hanya kolom publik dari tabel publik.
grant select (id, name, slug, description, archived_at) on public.cabinets to anon;
grant select (id, cabinet_id, label, slug, starts_on, ends_on, status, vision, mission, published_at)
  on public.cabinet_periods to anon;
grant select (id, period_id, parent_id, kind, name, slug, description, display_order) on public.org_units to anon;
grant select (id, key, label, display_rank) on public.positions to anon;
grant select (id, full_name, public_slug, photo_asset_id, display_bio) on public.people to anon;
grant select (id, person_id, period_id, unit_id, position_id, historical_title, sort_order, status)
  on public.memberships to anon;
grant select (id, period_id, unit_id, kind, slug, published_revision_id, published_at) on public.content_items to anon;
grant select (id, content_id, revision_no, title, summary, body_payload, created_at) on public.content_revisions to anon;
grant select (content_id, article_type, category_hint, seo_title, seo_description) on public.articles to anon;
grant select (content_id, planned_start, planned_end, operational_status, cancel_reason) on public.programs to anon;
grant select (content_id, program_id, start_at, end_at, venue, is_cancelled, registration_open_at,
  registration_close_at, capacity, registration_enabled) on public.events to anon;
grant select (content_id, event_id, cover_asset_id) on public.albums to anon;
grant select (content_id, revision_id, media_id, purpose, sort_order) on public.content_media to anon;
grant select (album_id, revision_id, media_id, sort_order, caption) on public.album_items to anon;
grant select (id, kind, name, slug) on public.categories to anon;
grant select (revision_id, content_id, category_id) on public.content_categories to anon;
grant select (id, period_id, unit_id, bucket, object_key, mime, width, height, alt_text, caption, credit, source_url)
  on public.media_assets to anon;
grant select (id, official_name, website_url, public_logo_asset_id, public_description) on public.partners to anon;
grant select (id, period_id, partner_id, event_id, kind, starts_on, ends_on, state, public_summary)
  on public.partnerships to anon;
grant select (id, period_id, unit_id, event_id, slug, title, requirements, opens_at, closes_at, capacity, state,
  form_schema, form_version) on public.volunteer_openings to anon;
grant select (id, name, quantity_total, state) on public.inventory_items to anon;
grant select (logo_asset_id, hero_desktop_asset_id, hero_mobile_asset_id, hero_focal_point, overlay_strength,
  public_contacts, theme_defaults, home_sections) on public.site_settings to anon;
grant select (slug, title, published_body, published_at) on public.site_pages to anon;
grant select (id, question, answer, category, sort_order) on public.faq_items to anon;
grant select (key, enabled) on public.service_flags to anon;

-- Tulis langsung oleh authenticated hanya untuk tabel administratif sederhana;
-- RLS menentukan siapa yang lolos. Sisanya lewat RPC.
grant insert, update on public.cabinets, public.cabinet_periods, public.org_units, public.positions,
  public.people, public.memberships to authenticated;
grant insert on public.media_assets to authenticated;
grant update on public.site_settings, public.site_pages to authenticated;
grant insert, update, delete on public.faq_items to authenticated;
grant insert, update on public.categories to authenticated;

-- ===========================================================================
-- POLICY: data publik (anon + authenticated)
-- ===========================================================================
create policy cabinets_public_read on public.cabinets for select to anon, authenticated
  using (exists (select 1 from public.cabinet_periods p where p.cabinet_id = cabinets.id and private.period_is_public(p.id)));
create policy cabinet_periods_public_read on public.cabinet_periods for select to anon, authenticated
  using (private.period_is_public(id));
create policy org_units_public_read on public.org_units for select to anon, authenticated
  using (private.period_is_public(period_id));
create policy positions_public_read on public.positions for select to anon, authenticated
  using (true);
create policy people_public_read on public.people for select to anon, authenticated
  using (private.person_is_public(id));
create policy memberships_public_read on public.memberships for select to anon, authenticated
  using (
    status <> 'revoked'
    and private.period_is_public(period_id)
    and private.person_is_public(person_id)
  );

create policy content_items_public_read on public.content_items for select to anon, authenticated
  using (published_revision_id is not null and archived_at is null and private.period_is_public(period_id));
create policy content_revisions_public_read on public.content_revisions for select to anon, authenticated
  using (private.revision_is_public(id));
create policy articles_public_read on public.articles for select to anon, authenticated
  using (private.content_is_public(content_id));
create policy programs_public_read on public.programs for select to anon, authenticated
  using (private.content_is_public(content_id));
create policy events_public_read on public.events for select to anon, authenticated
  using (private.content_is_public(content_id));
create policy albums_public_read on public.albums for select to anon, authenticated
  using (private.content_is_public(content_id));
create policy content_media_public_read on public.content_media for select to anon, authenticated
  using (
    private.revision_is_public(revision_id)
    and exists (select 1 from public.media_assets m where m.id = media_id and m.visibility = 'public')
  );
create policy album_items_public_read on public.album_items for select to anon, authenticated
  using (
    private.revision_is_public(revision_id)
    and exists (select 1 from public.media_assets m where m.id = media_id and m.visibility = 'public')
  );
create policy categories_public_read on public.categories for select to anon, authenticated
  using (true);
create policy content_categories_public_read on public.content_categories for select to anon, authenticated
  using (private.revision_is_public(revision_id));
create policy media_assets_public_read on public.media_assets for select to anon, authenticated
  using (visibility = 'public' and rights_state = 'approved');

create policy partners_public_read on public.partners for select to anon, authenticated
  using (
    verified_at is not null
    and exists (
      select 1 from public.partnerships ps
      where ps.partner_id = partners.id and ps.public_approved_at is not null and ps.state in ('active', 'completed')
    )
  );
create policy partnerships_public_read on public.partnerships for select to anon, authenticated
  using (public_approved_at is not null and state in ('active', 'completed') and private.period_is_public(period_id));
create policy volunteer_openings_public_read on public.volunteer_openings for select to anon, authenticated
  using (state in ('open', 'closed') and private.service_enabled('volunteer'));
create policy inventory_items_public_read on public.inventory_items for select to anon, authenticated
  using (state = 'available' and private.service_enabled('inventaris'));
create policy site_settings_public_read on public.site_settings for select to anon, authenticated
  using (true);
create policy site_pages_public_read on public.site_pages for select to anon, authenticated
  using (published_at is not null);
create policy faq_items_public_read on public.faq_items for select to anon, authenticated
  using (published);
create policy service_flags_public_read on public.service_flags for select to anon, authenticated
  using (true);

-- ===========================================================================
-- POLICY: portal (authenticated)
-- ===========================================================================

-- Organisasi: semua akun aktif boleh membaca struktur termasuk draft;
-- tulis hanya organization.manage pada periode terkait (atau global).
create policy cabinets_staff_read on public.cabinets for select to authenticated
  using (private.current_account_id() is not null);
create policy cabinets_manage_insert on public.cabinets for insert to authenticated
  with check (private.has_permission('organization.manage'));
create policy cabinets_manage_update on public.cabinets for update to authenticated
  using (private.has_permission('organization.manage'))
  with check (private.has_permission('organization.manage'));

create policy cabinet_periods_staff_read on public.cabinet_periods for select to authenticated
  using (private.current_account_id() is not null);
-- Status periode hanya berubah lewat RPC activate_period; insert selalu draft.
create policy cabinet_periods_manage_insert on public.cabinet_periods for insert to authenticated
  with check (private.has_permission('organization.manage') and status = 'draft');
create policy cabinet_periods_manage_update on public.cabinet_periods for update to authenticated
  using (private.has_permission('organization.manage'))
  with check (private.has_permission('organization.manage'));

create policy org_units_staff_read on public.org_units for select to authenticated
  using (private.current_account_id() is not null);
create policy org_units_manage_insert on public.org_units for insert to authenticated
  with check (private.has_permission_in_period('organization.manage', period_id));
create policy org_units_manage_update on public.org_units for update to authenticated
  using (private.has_permission_in_period('organization.manage', period_id))
  with check (private.has_permission_in_period('organization.manage', period_id));

create policy positions_manage_insert on public.positions for insert to authenticated
  with check (private.has_permission('organization.manage'));
create policy positions_manage_update on public.positions for update to authenticated
  using (private.has_permission('organization.manage'))
  with check (private.has_permission('organization.manage'));

create policy people_staff_read on public.people for select to authenticated
  using (private.current_account_id() is not null);
create policy people_manage_insert on public.people for insert to authenticated
  with check (private.has_permission('organization.manage') or private.has_permission('identity.manage'));
create policy people_manage_update on public.people for update to authenticated
  using (private.has_permission('organization.manage') or private.has_permission('identity.manage'))
  with check (private.has_permission('organization.manage') or private.has_permission('identity.manage'));

create policy memberships_staff_read on public.memberships for select to authenticated
  using (private.current_account_id() is not null);
create policy memberships_manage_insert on public.memberships for insert to authenticated
  with check (private.has_permission_in_period('organization.manage', period_id));
create policy memberships_manage_update on public.memberships for update to authenticated
  using (private.has_permission_in_period('organization.manage', period_id))
  with check (private.has_permission_in_period('organization.manage', period_id));

-- Identitas privat: hanya identity.manage (global atau periode aktif).
create policy person_private_identity_read on public.person_private for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));
create policy import_batches_identity_read on public.import_batches for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));
create policy import_rows_identity_read on public.import_rows for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));
create policy identity_reviews_identity_read on public.identity_reviews for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));
create policy pdh_rules_identity_read on public.pdh_rules for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));
create policy member_codes_identity_read on public.member_codes for select to authenticated
  using (private.has_permission('identity.manage') or private.has_permission_in_period('identity.manage', private.active_period_id()));

-- Akun: profil diri sendiri; accounts.manage melihat semua. Tulis lewat server.
create policy accounts_self_read on public.accounts for select to authenticated
  using (auth_user_id = auth.uid());
create policy accounts_manage_read on public.accounts for select to authenticated
  using (private.has_permission('accounts.manage'));
create policy roles_staff_read on public.roles for select to authenticated
  using (private.current_account_id() is not null);
create policy permissions_staff_read on public.permissions for select to authenticated
  using (private.current_account_id() is not null);
create policy role_permissions_staff_read on public.role_permissions for select to authenticated
  using (private.current_account_id() is not null);
create policy role_assignments_self_read on public.role_assignments for select to authenticated
  using (account_id = private.current_account_id());
create policy role_assignments_manage_read on public.role_assignments for select to authenticated
  using (private.has_permission('accounts.manage'));

-- CMS: baca draft/revisi/riwayat sesuai scope. Tulis lewat RPC.
create policy content_items_staff_read on public.content_items for select to authenticated
  using (private.can_view_content(id));
create policy content_revisions_staff_read on public.content_revisions for select to authenticated
  using (private.can_view_content(content_id));
create policy approval_actions_staff_read on public.approval_actions for select to authenticated
  using (private.can_view_content(content_id));
create policy articles_staff_read on public.articles for select to authenticated
  using (private.can_view_content(content_id));
create policy programs_staff_read on public.programs for select to authenticated
  using (private.can_view_content(content_id));
create policy events_staff_read on public.events for select to authenticated
  using (private.can_view_content(content_id));
create policy albums_staff_read on public.albums for select to authenticated
  using (private.can_view_content(content_id));
create policy content_media_staff_read on public.content_media for select to authenticated
  using (private.can_view_content(content_id));
create policy album_items_staff_read on public.album_items for select to authenticated
  using (private.can_view_content(album_id));
create policy content_categories_staff_read on public.content_categories for select to authenticated
  using (private.can_view_content(content_id));
create policy categories_manage_insert on public.categories for insert to authenticated
  with check (private.has_permission_in_period('content.publish', private.active_period_id()) or private.has_permission('settings.manage'));
create policy categories_manage_update on public.categories for update to authenticated
  using (private.has_permission_in_period('content.publish', private.active_period_id()) or private.has_permission('settings.manage'))
  with check (private.has_permission_in_period('content.publish', private.active_period_id()) or private.has_permission('settings.manage'));

-- Media: pengunggah melihat miliknya; media.approve melihat periode-nya.
create policy media_assets_staff_read on public.media_assets for select to authenticated
  using (
    uploaded_by = private.current_account_id()
    or (period_id is not null and private.has_permission_in_period('media.approve', period_id))
    or private.has_permission('media.approve')
  );
create policy media_assets_upload_insert on public.media_assets for insert to authenticated
  with check (
    uploaded_by = private.current_account_id()
    and bucket = 'private-media'
    and visibility = 'private'
    and rights_state in ('unknown', 'pending')
    and period_id is not null
    and private.has_permission('media.upload', period_id, unit_id)
  );

-- Layanan: setiap layanan punya permission sendiri; Super Admin tidak otomatis.
create policy partnership_applications_staff_read on public.partnership_applications for select to authenticated
  using (private.has_permission_in_period('partnership.manage', period_id));
create policy partnerships_staff_read on public.partnerships for select to authenticated
  using (private.has_permission_in_period('partnership.manage', period_id));
create policy partners_staff_read on public.partners for select to authenticated
  using (private.has_permission_in_period('partnership.manage', private.active_period_id()));
create policy event_registrations_staff_read on public.event_registrations for select to authenticated
  using (exists (
    select 1 from public.content_items c
    where c.id = event_registrations.event_id and private.has_permission('registration.manage', c.period_id, c.unit_id)
  ));
create policy volunteer_openings_staff_read on public.volunteer_openings for select to authenticated
  using (private.has_permission_in_period('volunteer.manage', period_id));
create policy volunteer_applications_staff_read on public.volunteer_applications for select to authenticated
  using (exists (
    select 1 from public.volunteer_openings o
    where o.id = volunteer_applications.opening_id and private.has_permission('volunteer.manage', o.period_id, o.unit_id)
  ));
create policy letter_requests_staff_read on public.letter_requests for select to authenticated
  using (private.has_permission_in_period('letter.manage', period_id));
create policy inventory_items_staff_read on public.inventory_items for select to authenticated
  using (private.has_permission_in_period('inventory.manage', private.active_period_id()));
create policy inventory_loans_staff_read on public.inventory_loans for select to authenticated
  using (private.has_permission_in_period('inventory.manage', period_id));
create policy contact_messages_staff_read on public.contact_messages for select to authenticated
  using (private.has_permission_in_period('contact.manage', coalesce(period_id, private.active_period_id())));
create policy aspiration_receipts_staff_read on public.aspiration_receipts for select to authenticated
  using (private.has_permission_in_period('aspiration.manage', period_id));
create policy service_updates_staff_read on public.service_updates for select to authenticated
  using (
    exists (select 1 from public.partnership_applications x where x.id = application_id
            and private.has_permission_in_period('partnership.manage', x.period_id))
    or exists (select 1 from public.event_registrations x join public.content_items c on c.id = x.event_id
               where x.id = registration_id and private.has_permission('registration.manage', c.period_id, c.unit_id))
    or exists (select 1 from public.volunteer_applications x join public.volunteer_openings o on o.id = x.opening_id
               where x.id = volunteer_application_id and private.has_permission('volunteer.manage', o.period_id, o.unit_id))
    or exists (select 1 from public.letter_requests x where x.id = letter_request_id
               and private.has_permission_in_period('letter.manage', x.period_id))
    or exists (select 1 from public.inventory_loans x where x.id = loan_id
               and private.has_permission_in_period('inventory.manage', x.period_id))
    or exists (select 1 from public.contact_messages x where x.id = contact_message_id
               and private.has_permission_in_period('contact.manage', coalesce(x.period_id, private.active_period_id())))
  );

-- Konfigurasi
create policy site_settings_manage_update on public.site_settings for update to authenticated
  using (private.has_permission('settings.manage'))
  with check (private.has_permission('settings.manage'));
create policy site_pages_staff_read on public.site_pages for select to authenticated
  using (private.has_permission('settings.manage') or private.has_permission_in_period('content.publish', private.active_period_id()));
create policy site_pages_manage_update on public.site_pages for update to authenticated
  using (private.has_permission('settings.manage'))
  with check (private.has_permission('settings.manage'));
create policy faq_items_staff_read on public.faq_items for select to authenticated
  using (private.has_permission('settings.manage'));
create policy faq_items_manage_insert on public.faq_items for insert to authenticated
  with check (private.has_permission('settings.manage'));
create policy faq_items_manage_update on public.faq_items for update to authenticated
  using (private.has_permission('settings.manage'))
  with check (private.has_permission('settings.manage'));
create policy faq_items_manage_delete on public.faq_items for delete to authenticated
  using (private.has_permission('settings.manage'));

-- Audit: baca dengan audit.read; tulis hanya via fungsi server terpercaya.
create policy audit_logs_read on public.audit_logs for select to authenticated
  using (private.has_permission('audit.read') or (period_id is not null and private.has_permission_in_period('audit.read', period_id)));
