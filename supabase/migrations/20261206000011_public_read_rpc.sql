-- 011 RPC baca publik untuk halaman organisasi.
-- SECURITY INVOKER: dijalankan dengan hak pemanggil (anon), sehingga RLS dan grant
-- per kolom dari 007 tetap berlaku. Fungsi hanya memakai kolom yang di-grant ke anon.
-- Kontrak: 04-publik/02-organisasi-kabinet-dan-divisi.md, 06-integrasi/02-api-contract.md

create or replace function public.public_site()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'settings', (
      select jsonb_build_object(
        'logo', (select m.object_key from public.media_assets m where m.id = s.logo_asset_id),
        'heroDesktop', (select jsonb_build_object('key', m.object_key, 'alt', m.alt_text, 'width', m.width, 'height', m.height)
                        from public.media_assets m where m.id = s.hero_desktop_asset_id),
        'heroMobile', (select jsonb_build_object('key', m.object_key, 'alt', m.alt_text, 'width', m.width, 'height', m.height)
                       from public.media_assets m where m.id = s.hero_mobile_asset_id),
        'heroFocalPoint', s.hero_focal_point,
        'overlayStrength', s.overlay_strength,
        'contacts', s.public_contacts,
        'theme', s.theme_defaults,
        'homeSections', s.home_sections
      )
      from public.site_settings s
      limit 1
    ),
    'flags', coalesce((select jsonb_object_agg(f.key, f.enabled) from public.service_flags f), '{}'::jsonb),
    'activePeriod', (
      select jsonb_build_object('label', p.label, 'slug', p.slug, 'cabinetName', c.name, 'cabinetSlug', c.slug)
      from public.cabinet_periods p
      join public.cabinets c on c.id = p.cabinet_id
      where p.status = 'active'
      limit 1
    ),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('slug', sp.slug, 'title', sp.title) order by sp.slug)
      from public.site_pages sp
    ), '[]'::jsonb)
  )
$$;

-- Satu anggota dalam bentuk DTO publik.
create or replace function public.public_member_json(
  p_person_id uuid, p_full_name text, p_slug text, p_photo uuid,
  p_title text, p_position_key text, p_rank integer
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'name', p_full_name,
    'slug', p_slug,
    'photo', (select m.object_key from public.media_assets m where m.id = p_photo),
    'title', p_title,
    'positionKey', p_position_key,
    'rank', p_rank
  )
$$;

create or replace function public.public_periods()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(cab order by (cab ->> 'latestLabel') desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'name', c.name,
      'slug', c.slug,
      'description', c.description,
      'latestLabel', max(p.label),
      'periods', jsonb_agg(
        jsonb_build_object(
          'label', p.label,
          'slug', p.slug,
          'status', p.status,
          'startsOn', p.starts_on,
          'endsOn', p.ends_on,
          'memberCount', (select count(*) from public.memberships m where m.period_id = p.id),
          'leaders', (
            select coalesce(jsonb_agg(jsonb_build_object('name', pe.full_name, 'slug', pe.public_slug, 'title', m.historical_title)
                                      order by pos.display_rank), '[]'::jsonb)
            from public.memberships m
            join public.people pe on pe.id = m.person_id
            join public.positions pos on pos.id = m.position_id
            where m.period_id = p.id and pos.key in ('ketua_himpunan', 'wakil_ketua_himpunan')
          )
        ) order by p.label desc
      )
    ) as cab
    from public.cabinets c
    join public.cabinet_periods p on p.cabinet_id = c.id
    group by c.id
  ) x
$$;

create or replace function public.public_period_detail(p_cabinet_slug text, p_period_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'cabinet', jsonb_build_object('name', c.name, 'slug', c.slug, 'description', c.description),
    'period', jsonb_build_object(
      'label', p.label, 'slug', p.slug, 'status', p.status,
      'startsOn', p.starts_on, 'endsOn', p.ends_on, 'vision', p.vision, 'mission', p.mission
    ),
    'siblings', (
      select coalesce(jsonb_agg(jsonb_build_object('label', s.label, 'slug', s.slug) order by s.label), '[]'::jsonb)
      from public.cabinet_periods s where s.cabinet_id = c.id
    ),
    'units', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'name', u.name, 'slug', u.slug, 'kind', u.kind, 'description', u.description,
          'members', (
            select coalesce(jsonb_agg(
              public.public_member_json(pe.id, pe.full_name, pe.public_slug, pe.photo_asset_id,
                                        m.historical_title, pos.key, pos.display_rank)
              order by pos.display_rank, m.sort_order, pe.full_name), '[]'::jsonb)
            from public.memberships m
            join public.people pe on pe.id = m.person_id
            join public.positions pos on pos.id = m.position_id
            where m.unit_id = u.id
          )
        ) order by u.display_order, u.name), '[]'::jsonb)
      from public.org_units u
      where u.period_id = p.id
    )
  )
  from public.cabinet_periods p
  join public.cabinets c on c.id = p.cabinet_id
  where c.slug = p_cabinet_slug and p.slug = p_period_slug
$$;

create or replace function public.public_unit(p_period_slug text, p_unit_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'cabinet', jsonb_build_object('name', c.name, 'slug', c.slug),
    'period', jsonb_build_object('label', p.label, 'slug', p.slug, 'status', p.status),
    'unit', jsonb_build_object('name', u.name, 'slug', u.slug, 'kind', u.kind, 'description', u.description),
    'members', (
      select coalesce(jsonb_agg(
        public.public_member_json(pe.id, pe.full_name, pe.public_slug, pe.photo_asset_id,
                                  m.historical_title, pos.key, pos.display_rank)
        order by pos.display_rank, m.sort_order, pe.full_name), '[]'::jsonb)
      from public.memberships m
      join public.people pe on pe.id = m.person_id
      join public.positions pos on pos.id = m.position_id
      where m.unit_id = u.id
    )
  )
  from public.org_units u
  join public.cabinet_periods p on p.id = u.period_id
  join public.cabinets c on c.id = p.cabinet_id
  where p.slug = p_period_slug and u.slug = p_unit_slug
$$;

create or replace function public.public_person(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'name', pe.full_name,
    'slug', pe.public_slug,
    'bio', pe.display_bio,
    'photo', (select m.object_key from public.media_assets m where m.id = pe.photo_asset_id),
    'history', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'cabinetName', c.name, 'cabinetSlug', c.slug,
        'periodLabel', p.label, 'periodSlug', p.slug, 'periodStatus', p.status,
        'unitName', u.name, 'unitSlug', u.slug,
        'title', m.historical_title
      ) order by p.label desc, pos.display_rank), '[]'::jsonb)
      from public.memberships m
      join public.cabinet_periods p on p.id = m.period_id
      join public.cabinets c on c.id = p.cabinet_id
      join public.org_units u on u.id = m.unit_id
      join public.positions pos on pos.id = m.position_id
      where m.person_id = pe.id
    )
  )
  from public.people pe
  where pe.public_slug = p_slug
$$;

create or replace function public.public_site_page(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object('slug', sp.slug, 'title', sp.title, 'body', sp.published_body, 'publishedAt', sp.published_at)
  from public.site_pages sp
  where sp.slug = p_slug
$$;

create or replace function public.public_faq()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('question', f.question, 'answer', f.answer, 'category', f.category)
                            order by f.category, f.sort_order), '[]'::jsonb)
  from public.faq_items f
$$;

revoke all on function public.public_site(), public.public_periods(),
  public.public_period_detail(text, text), public.public_unit(text, text), public.public_person(text),
  public.public_site_page(text), public.public_faq(),
  public.public_member_json(uuid, text, text, uuid, text, text, integer)
  from public;
grant execute on function public.public_site(), public.public_periods(),
  public.public_period_detail(text, text), public.public_unit(text, text), public.public_person(text),
  public.public_site_page(text), public.public_faq(),
  public.public_member_json(uuid, text, text, uuid, text, text, integer)
  to anon, authenticated, service_role;
