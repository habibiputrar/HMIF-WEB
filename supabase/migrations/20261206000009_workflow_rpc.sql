-- 009 RPC workflow: audit, aktivasi periode, CMS (create/revise/transition),
-- kuota registrasi kegiatan dan reservasi inventaris atomik.
-- Kontrak: 05-portal/03-alur-bisnis-dan-state-machine.md, 06-integrasi/02-api-contract.md
--
-- Kode error aplikasi (SQLSTATE):
--   HM401 belum login / akun tidak aktif     HM403 izin/scope ditolak
--   HM404 tidak ditemukan                    HM409 konflik versi/state
--   HM422 input tidak valid

-- ---------------------------------------------------------------------------
-- Audit (dipanggil dari fungsi lain; tidak diekspos ke klien)
-- ---------------------------------------------------------------------------
create or replace function private.write_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_period_id uuid,
  p_changes jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_account_id, action, entity_type, entity_id, period_id, request_id, changes_redacted)
  values (
    private.current_account_id(),
    p_action,
    p_entity_type,
    p_entity_id,
    p_period_id,
    coalesce(nullif(current_setting('hmif.request_id', true), ''), gen_random_uuid()::text),
    coalesce(p_changes, '{}'::jsonb)
  );
end;
$$;
revoke all on function private.write_audit(text, text, uuid, uuid, jsonb) from public, anon, authenticated;

create or replace function private.require_account()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select a.id into v_id
  from public.accounts a
  where a.auth_user_id = auth.uid() and a.status = 'active' and not a.must_change_password;
  if v_id is null then
    raise exception 'Sesi tidak valid atau password wajib diganti' using errcode = 'HM401';
  end if;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pergantian kabinet (atomik)
-- ---------------------------------------------------------------------------
create or replace function public.activate_period(
  p_period_id uuid,
  p_expected_active_id uuid,
  p_reason text,
  p_revoke_old_grants boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_account();
  v_current uuid;
  v_target_status text;
  v_revoked integer := 0;
begin
  if not private.has_permission('organization.manage') then
    raise exception 'Hanya admin organisasi global yang dapat mengaktifkan periode' using errcode = 'HM403';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Alasan serah terima wajib diisi' using errcode = 'HM422';
  end if;

  -- Serialisasi aktivasi; index only_one_active_period tetap menjadi jaring pengaman.
  perform pg_advisory_xact_lock(hashtext('hmif.activate_period'));

  select p.id into v_current from public.cabinet_periods p where p.status = 'active' for update;
  if v_current is distinct from p_expected_active_id then
    raise exception 'Periode aktif sudah berubah; muat ulang data' using errcode = 'HM409';
  end if;

  select p.status into v_target_status from public.cabinet_periods p where p.id = p_period_id for update;
  if v_target_status is null then
    raise exception 'Periode tidak ditemukan' using errcode = 'HM404';
  elsif v_target_status <> 'draft' then
    raise exception 'Hanya periode draft yang dapat diaktifkan' using errcode = 'HM409';
  end if;

  if v_current is not null then
    update public.cabinet_periods set status = 'archived' where id = v_current;
    if p_revoke_old_grants then
      update public.role_assignments
        set revoked_at = now(), revoked_by = v_actor, revoke_reason = 'Serah terima kabinet: ' || p_reason
        where period_id = v_current and revoked_at is null;
      get diagnostics v_revoked = row_count;
    end if;
  end if;

  update public.cabinet_periods
    set status = 'active', published_at = coalesce(published_at, now())
    where id = p_period_id;

  perform private.write_audit('period.activate', 'cabinet_period', p_period_id, p_period_id,
    jsonb_build_object('previous_period_id', v_current, 'revoked_grants', v_revoked, 'reason', p_reason));

  return p_period_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- CMS
-- ---------------------------------------------------------------------------
create or replace function public.content_create(
  p_kind text,
  p_period_id uuid,
  p_unit_id uuid,
  p_slug text,
  p_title text,
  p_summary text,
  p_body jsonb,
  p_subtype jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_account();
  v_content uuid;
  v_revision uuid;
begin
  if not private.has_permission('content.create', p_period_id, p_unit_id) then
    raise exception 'Tidak berwenang membuat konten pada scope ini' using errcode = 'HM403';
  end if;
  if not exists (select 1 from public.cabinet_periods p where p.id = p_period_id and p.status = 'active') then
    raise exception 'Konten baru hanya untuk periode aktif' using errcode = 'HM422';
  end if;
  if p_kind not in ('article', 'program', 'event', 'album') then
    raise exception 'Jenis konten tidak dikenal' using errcode = 'HM422';
  end if;

  insert into public.content_items (period_id, unit_id, kind, slug, author_account_id)
  values (p_period_id, p_unit_id, p_kind, p_slug, v_actor)
  returning id into v_content;

  insert into public.content_revisions (content_id, revision_no, title, summary, body_payload, created_by)
  values (v_content, 1, p_title, p_summary, coalesce(p_body, '{}'::jsonb), v_actor)
  returning id into v_revision;

  update public.content_items set current_revision_id = v_revision where id = v_content;

  case p_kind
    when 'article' then
      insert into public.articles (content_id, article_type, category_hint, seo_title, seo_description)
      values (v_content, coalesce(p_subtype ->> 'article_type', 'news'), p_subtype ->> 'category_hint',
              p_subtype ->> 'seo_title', p_subtype ->> 'seo_description');
    when 'program' then
      insert into public.programs (content_id, planned_start, planned_end)
      values (v_content, (p_subtype ->> 'planned_start')::date, (p_subtype ->> 'planned_end')::date);
    when 'event' then
      insert into public.events (content_id, start_at, end_at, venue)
      values (v_content, (p_subtype ->> 'start_at')::timestamptz, (p_subtype ->> 'end_at')::timestamptz,
              p_subtype ->> 'venue');
    when 'album' then
      insert into public.albums (content_id) values (v_content);
  end case;

  perform private.write_audit('content.create', 'content_item', v_content, p_period_id,
    jsonb_build_object('kind', p_kind, 'slug', p_slug));
  return v_content;
end;
$$;

-- Simpan revisi baru. Snapshot terbit tidak berubah sampai dipublish lagi.
create or replace function public.content_save_revision(
  p_content_id uuid,
  p_expected_version integer,
  p_title text,
  p_summary text,
  p_body jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_account();
  v_item public.content_items%rowtype;
  v_revision uuid;
  v_next integer;
begin
  select * into v_item from public.content_items where id = p_content_id for update;
  if not found then
    raise exception 'Konten tidak ditemukan' using errcode = 'HM404';
  end if;

  if not (
    (v_item.author_account_id = v_actor and private.has_permission('content.edit_own', v_item.period_id, v_item.unit_id))
    or private.has_permission('content.edit_unit', v_item.period_id, v_item.unit_id)
  ) then
    raise exception 'Tidak berwenang mengubah konten ini' using errcode = 'HM403';
  end if;

  if v_item.workflow_state not in ('draft', 'changes_requested', 'published') then
    raise exception 'Konten sedang direview atau diarsipkan' using errcode = 'HM409';
  end if;
  if v_item.lock_version <> p_expected_version then
    raise exception 'Konten sudah diubah orang lain; muat ulang atau salin draft' using errcode = 'HM409';
  end if;

  select coalesce(max(r.revision_no), 0) + 1 into v_next
  from public.content_revisions r where r.content_id = p_content_id;

  insert into public.content_revisions (content_id, revision_no, title, summary, body_payload, created_by)
  values (p_content_id, v_next, p_title, p_summary, coalesce(p_body, '{}'::jsonb), v_actor)
  returning id into v_revision;

  update public.content_items
    set current_revision_id = v_revision, workflow_state = 'draft', lock_version = lock_version + 1
    where id = p_content_id;

  perform private.write_audit('content.revise', 'content_item', p_content_id, v_item.period_id,
    jsonb_build_object('revision_no', v_next));
  return v_revision;
end;
$$;

create or replace function public.content_transition(
  p_content_id uuid,
  p_action text,
  p_revision_id uuid,
  p_expected_version integer,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_account();
  v_item public.content_items%rowtype;
  v_to text;
  v_allowed boolean := false;
  v_is_author boolean;
begin
  select * into v_item from public.content_items where id = p_content_id for update;
  if not found then
    raise exception 'Konten tidak ditemukan' using errcode = 'HM404';
  end if;
  if v_item.lock_version <> p_expected_version then
    raise exception 'Versi konten berubah; muat ulang' using errcode = 'HM409';
  end if;
  if p_revision_id is distinct from v_item.current_revision_id then
    raise exception 'Aksi harus pada revisi terkini' using errcode = 'HM409';
  end if;

  v_is_author := v_item.author_account_id = v_actor;

  -- Allowlist transisi + izin. Reviewer tidak boleh menyetujui konten sendiri.
  case p_action
    when 'submit' then
      v_to := 'submitted';
      v_allowed := v_item.workflow_state = 'draft' and (
        (v_is_author and private.has_permission('content.edit_own', v_item.period_id, v_item.unit_id))
        or private.has_permission('content.edit_unit', v_item.period_id, v_item.unit_id));
    when 'check' then
      v_to := 'checked';
      v_allowed := v_item.workflow_state = 'submitted' and not v_is_author
        and private.has_permission('content.check', v_item.period_id, v_item.unit_id);
    when 'approve_unit' then
      v_to := 'unit_approved';
      v_allowed := v_item.workflow_state = 'checked' and not v_is_author
        and private.has_permission('content.approve_unit', v_item.period_id, v_item.unit_id);
    when 'publish' then
      v_to := 'published';
      v_allowed := v_item.workflow_state = 'unit_approved' and not v_is_author
        and private.has_permission('content.publish', v_item.period_id, null);
    when 'request_changes' then
      v_to := 'changes_requested';
      v_allowed := not v_is_author and (
        (v_item.workflow_state = 'submitted' and private.has_permission('content.check', v_item.period_id, v_item.unit_id))
        or (v_item.workflow_state = 'checked' and private.has_permission('content.approve_unit', v_item.period_id, v_item.unit_id))
        or (v_item.workflow_state = 'unit_approved' and private.has_permission('content.publish', v_item.period_id, null)));
    when 'archive' then
      v_to := 'archived';
      v_allowed := v_item.published_revision_id is not null
        and private.has_permission('content.publish', v_item.period_id, null);
    else
      raise exception 'Aksi tidak dikenal' using errcode = 'HM422';
  end case;

  if not v_allowed then
    raise exception 'Transisi % dari % tidak diizinkan', p_action, v_item.workflow_state using errcode = 'HM403';
  end if;
  if p_action in ('request_changes', 'archive') and length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Alasan wajib diisi' using errcode = 'HM422';
  end if;

  if p_action = 'publish' then
    -- Semua media pada revisi harus publik dan berizin.
    if exists (
      select 1 from public.content_media cm join public.media_assets m on m.id = cm.media_id
      where cm.revision_id = p_revision_id and not (m.visibility = 'public' and m.rights_state = 'approved')
      union all
      select 1 from public.album_items ai join public.media_assets m on m.id = ai.media_id
      where ai.revision_id = p_revision_id and not (m.visibility = 'public' and m.rights_state = 'approved')
    ) then
      raise exception 'Revisi memuat media yang belum disetujui' using errcode = 'HM422';
    end if;

    update public.content_items
      set workflow_state = 'published',
          published_revision_id = p_revision_id,
          published_at = coalesce(published_at, now()),
          archived_at = null,
          lock_version = lock_version + 1
      where id = p_content_id;
  elsif p_action = 'archive' then
    update public.content_items
      set workflow_state = 'archived',
          published_revision_id = null,
          published_at = null,
          archived_at = now(),
          lock_version = lock_version + 1
      where id = p_content_id;
  else
    update public.content_items
      set workflow_state = v_to, lock_version = lock_version + 1
      where id = p_content_id;
  end if;

  insert into public.approval_actions (content_id, revision_id, actor_id, action, from_state, to_state, reason)
  values (p_content_id, p_revision_id, v_actor, p_action, v_item.workflow_state, v_to, p_reason);

  perform private.write_audit('content.' || p_action, 'content_item', p_content_id, v_item.period_id,
    jsonb_build_object('from', v_item.workflow_state, 'to', v_to));
  return v_to;
end;
$$;

-- ---------------------------------------------------------------------------
-- Registrasi kegiatan: window, status terbit dan kuota diperiksa atomik.
-- Submit publik dilakukan server (service_role); trigger tetap menegakkan aturan.
-- ---------------------------------------------------------------------------
create or replace function public.guard_event_registration()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_confirmed integer;
begin
  select * into v_event from public.events where content_id = new.event_id for update;

  if not v_event.registration_enabled
     or v_event.is_cancelled
     or now() < v_event.registration_open_at
     or now() > v_event.registration_close_at
     or not exists (
       select 1 from public.content_items c
       where c.id = new.event_id and c.published_revision_id is not null and c.archived_at is null
     ) then
    raise exception 'Pendaftaran kegiatan tidak dibuka' using errcode = 'HM409';
  end if;

  if v_event.capacity is not null then
    select count(*) into v_confirmed
    from public.event_registrations r
    where r.event_id = new.event_id and r.state = 'confirmed';
    new.state := case when v_confirmed < v_event.capacity then 'confirmed' else 'waitlisted' end;
  else
    new.state := 'confirmed';
  end if;
  return new;
end;
$$;

create trigger event_registrations_quota
  before insert on public.event_registrations
  for each row execute function public.guard_event_registration();

-- ---------------------------------------------------------------------------
-- Inventaris: cegah overbooking pada rentang waktu yang tumpang tindih.
-- ---------------------------------------------------------------------------
create or replace function public.guard_inventory_overbooking()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_total integer;
  v_used integer;
begin
  if new.state not in ('approved', 'borrowed') then
    return new;
  end if;

  select i.quantity_total into v_total from public.inventory_items i where i.id = new.item_id for update;

  select coalesce(sum(l.quantity), 0) into v_used
  from public.inventory_loans l
  where l.item_id = new.item_id
    and l.id <> new.id
    and l.state in ('approved', 'borrowed')
    and tstzrange(l.start_at, l.end_at, '[)') && tstzrange(new.start_at, new.end_at, '[)');

  if v_used + new.quantity > v_total then
    raise exception 'Jumlah barang tidak cukup pada rentang waktu tersebut' using errcode = 'HM409';
  end if;
  return new;
end;
$$;

create trigger inventory_loans_overbooking
  before insert or update of state, quantity, start_at, end_at, item_id on public.inventory_loans
  for each row execute function public.guard_inventory_overbooking();

-- ---------------------------------------------------------------------------
-- Hak eksekusi: RPC hanya untuk authenticated; fungsi trigger tidak dipanggil klien.
-- ---------------------------------------------------------------------------
revoke all on function public.activate_period(uuid, uuid, text, boolean) from public, anon;
revoke all on function public.content_create(text, uuid, uuid, text, text, text, jsonb, jsonb) from public, anon;
revoke all on function public.content_save_revision(uuid, integer, text, text, jsonb) from public, anon;
revoke all on function public.content_transition(uuid, text, uuid, integer, text) from public, anon;
grant execute on function public.activate_period(uuid, uuid, text, boolean) to authenticated, service_role;
grant execute on function public.content_create(text, uuid, uuid, text, text, text, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.content_save_revision(uuid, integer, text, text, jsonb) to authenticated, service_role;
grant execute on function public.content_transition(uuid, text, uuid, integer, text) to authenticated, service_role;

revoke all on function private.require_account() from public, anon;
grant execute on function private.require_account() to authenticated, service_role;
