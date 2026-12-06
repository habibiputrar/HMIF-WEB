-- 012 RPC baca publik untuk konten: berita/pengumuman/peluang, prestasi, album dan foto galeri.
-- SECURITY INVOKER: RLS 007 memastikan hanya snapshot terbit + media publik berizin yang terbaca.
-- Kontrak: 04-publik/03-proker-agenda-dan-publikasi.md, 04-publik/04-galeri-dan-sumber-media.md

-- Policy RLS media (007) memeriksa visibility/rights_state; anon perlu hak baca kolom
-- non-sensitif ini agar policy dapat dievaluasi saat RPC menyentuh media.
grant select (visibility, rights_state) on public.media_assets to anon;

-- Ringkasan satu artikel dari snapshot terbit.
create or replace function public.public_article_card(p_content_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', c.slug,
    'title', r.title,
    'summary', r.summary,
    'publishedAt', c.published_at,
    'type', a.article_type,
    'period', p.label,
    'unit', u.name,
    'cover', (
      select jsonb_build_object('key', m.object_key, 'alt', m.alt_text, 'width', m.width, 'height', m.height)
      from public.content_media cm
      join public.media_assets m on m.id = cm.media_id
      where cm.revision_id = r.id and cm.purpose = 'cover'
      limit 1
    ),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('name', cat.name, 'slug', cat.slug) order by cat.name)
      from public.content_categories cc
      join public.categories cat on cat.id = cc.category_id
      where cc.revision_id = r.id
    ), '[]'::jsonb)
  )
  from public.content_items c
  join public.content_revisions r on r.id = c.published_revision_id
  join public.articles a on a.content_id = c.id
  join public.cabinet_periods p on p.id = c.period_id
  left join public.org_units u on u.id = c.unit_id
  where c.id = p_content_id
$$;

create or replace function public.public_articles(
  p_type text default null,
  p_category text default null,
  p_exclude_category text default null,
  p_limit integer default 6,
  p_offset integer default 0
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'total', (
      select count(*)
      from public.content_items c
      join public.articles a on a.content_id = c.id
      where c.kind = 'article'
        and (p_type is null or a.article_type = p_type)
        and (p_category is null or exists (
          select 1 from public.content_categories cc join public.categories cat on cat.id = cc.category_id
          where cc.revision_id = c.published_revision_id and cat.slug = p_category))
        and (p_exclude_category is null or not exists (
          select 1 from public.content_categories cc join public.categories cat on cat.id = cc.category_id
          where cc.revision_id = c.published_revision_id and cat.slug = p_exclude_category))
    ),
    'items', coalesce((
      select jsonb_agg(public.public_article_card(x.id) order by x.published_at desc, x.id)
      from (
        select c.id, c.published_at
        from public.content_items c
        join public.articles a on a.content_id = c.id
        where c.kind = 'article'
          and (p_type is null or a.article_type = p_type)
          and (p_category is null or exists (
            select 1 from public.content_categories cc join public.categories cat on cat.id = cc.category_id
            where cc.revision_id = c.published_revision_id and cat.slug = p_category))
          and (p_exclude_category is null or not exists (
            select 1 from public.content_categories cc join public.categories cat on cat.id = cc.category_id
            where cc.revision_id = c.published_revision_id and cat.slug = p_exclude_category))
        order by c.published_at desc, c.id
        limit least(greatest(coalesce(p_limit, 6), 1), 100)
        offset greatest(coalesce(p_offset, 0), 0)
      ) x
    ), '[]'::jsonb)
  )
$$;

create or replace function public.public_article(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select public.public_article_card(c.id) || jsonb_build_object(
    'body', r.body_payload,
    'seoTitle', a.seo_title,
    'seoDescription', a.seo_description
  )
  from public.content_items c
  join public.content_revisions r on r.id = c.published_revision_id
  join public.articles a on a.content_id = c.id
  where c.kind = 'article' and c.slug = p_slug
$$;

create or replace function public.public_albums(p_limit integer default 6)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.card order by x.published_at desc), '[]'::jsonb)
  from (
    select c.published_at, jsonb_build_object(
      'slug', c.slug,
      'title', r.title,
      'summary', r.summary,
      'publishedAt', c.published_at,
      'period', p.label,
      'photoCount', (select count(*) from public.album_items ai where ai.revision_id = r.id),
      'cover', coalesce(
        (select jsonb_build_object('key', m.object_key, 'alt', m.alt_text) from public.media_assets m where m.id = al.cover_asset_id),
        (select jsonb_build_object('key', m.object_key, 'alt', m.alt_text)
         from public.album_items ai join public.media_assets m on m.id = ai.media_id
         where ai.revision_id = r.id order by ai.sort_order limit 1)
      )
    ) as card
    from public.content_items c
    join public.content_revisions r on r.id = c.published_revision_id
    join public.albums al on al.content_id = c.id
    join public.cabinet_periods p on p.id = c.period_id
    where c.kind = 'album'
    order by c.published_at desc
    limit least(greatest(coalesce(p_limit, 6), 1), 50)
  ) x
$$;

-- Foto terbaru dari album terbit, untuk strip dokumentasi beranda.
create or replace function public.public_gallery_photos(p_limit integer default 12)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.photo order by x.published_at desc, x.sort_order), '[]'::jsonb)
  from (
    select c.published_at, ai.sort_order, jsonb_build_object(
      'key', m.object_key,
      'alt', m.alt_text,
      'caption', coalesce(ai.caption, m.caption),
      'credit', m.credit,
      'width', m.width,
      'height', m.height,
      'album', r.title,
      'albumSlug', c.slug
    ) as photo
    from public.content_items c
    join public.content_revisions r on r.id = c.published_revision_id
    join public.album_items ai on ai.revision_id = r.id
    join public.media_assets m on m.id = ai.media_id
    where c.kind = 'album'
    order by c.published_at desc, ai.sort_order
    limit least(greatest(coalesce(p_limit, 12), 1), 48)
  ) x
$$;

-- public_site ditambah penanda konten agar menu/section hanya muncul bila ada isi.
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
    ), '[]'::jsonb),
    'content', jsonb_build_object(
      'articles', (select count(*) from public.content_items c where c.kind = 'article'),
      'albums', (select count(*) from public.content_items c where c.kind = 'album')
    )
  )
$$;

revoke all on function public.public_article_card(uuid), public.public_articles(text, text, text, integer, integer),
  public.public_article(text), public.public_albums(integer), public.public_gallery_photos(integer)
  from public;
grant execute on function public.public_article_card(uuid), public.public_articles(text, text, text, integer, integer),
  public.public_article(text), public.public_albums(integer), public.public_gallery_photos(integer)
  to anon, authenticated, service_role;
