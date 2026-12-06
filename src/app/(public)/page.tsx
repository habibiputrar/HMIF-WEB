import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  AchievementCard,
  AlbumGrid,
  AnnouncementCard,
  ArticleCardView,
  PhotoMarquee,
} from "@/components/editorial/content-cards";
import { LocationMap } from "@/components/editorial/location-map";
import { MemberCard, pad } from "@/components/editorial/members";
import { ArrowButton, Chip, Container, Eyebrow, SectionHeading, StatusBadge } from "@/components/editorial/primitives";
import { CountUp } from "@/components/motion/count-up";
import { HexNetwork } from "@/components/motion/hex-network";
import { Reveal } from "@/components/motion/reveal";
import { Spotlight } from "@/components/motion/spotlight";
import {
  ACHIEVEMENT_CATEGORY,
  getAlbums,
  getArticles,
  getGalleryPhotos,
  type AlbumCard,
  type ArticleCard,
  type GalleryPhoto,
} from "@/features/content/public-content";
import {
  getCabinetArchive,
  getPeriodDetail,
  getSite,
  groupUnits,
  type CabinetArchive,
  type PeriodDetail,
  type SiteData,
} from "@/features/organization/public-data";
import { publicMediaUrl } from "@/lib/data/public-rpc";
import { PageTransition } from "@/components/motion/page-transition";
import { FORWARD } from "@/components/motion/page-transition";

function HexGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2l8.66 5v10L12 22l-8.66-5V7z" fill="currentColor" />
    </svg>
  );
}

function Hero({ site, archive, detail }: { site: SiteData; archive: CabinetArchive[]; detail: PeriodDetail | null }) {
  const active = site.activePeriod;
  const photo = site.settings?.heroDesktop;
  const focal = site.settings?.heroFocalPoint ?? { x: 70, y: 50 };
  const hasAbout = site.pages.some((p) => p.slug === "tentang");

  const periods = archive.reduce((n, c) => n + c.periods.length, 0);
  const activeMembers = archive.flatMap((c) => c.periods).find((p) => p.status === "active")?.memberCount ?? 0;
  const divisions = detail ? groupUnits(detail.units).divisions.length : 0;
  const stats = [
    { value: archive.length, label: "Kabinet tercatat" },
    { value: periods, label: "Periode kepengurusan" },
    ...(active ? [{ value: activeMembers, label: "Pengurus aktif" }] : []),
    ...(divisions ? [{ value: divisions, label: "Divisi aktif" }] : []),
  ];

  return (
    <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px]">
      {photo ? (
        <>
          {/* Foto dokumentasi asli dari CMS bila tersedia. */}
          <Image
            src={publicMediaUrl(photo.key) ?? ""}
            alt={photo.alt ?? ""}
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
            style={{ objectPosition: `${focal.x}% ${focal.y}%` }}
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-background/80" />
        </>
      ) : (
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      )}

      <Container className="grid min-h-[calc(100svh-72px)] content-center gap-10 pb-10 pt-10 lg:max-h-[900px] lg:grid-cols-12 lg:pb-14">
        <div className="lg:col-span-7">
          {active && (
            <div className="animate-rise flex flex-wrap items-center gap-2">
              <Chip tone="solid">Kabinet {active.cabinetName}</Chip>
              <Chip>{active.label}</Chip>
            </div>
          )}
          <h1 className="mt-8">
            <span className="text-display animate-rise block text-[96px] [animation-delay:80ms] sm:text-[150px] lg:text-[190px]">
              HMIF
            </span>
            <span className="text-display animate-rise mt-2 block text-[42px] text-muted-foreground [animation-delay:160ms] sm:text-6xl lg:text-[72px]">
              Universitas{" "}
              <span className="relative inline-block text-foreground">
                Andalas
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 -z-10 h-[0.32em] w-full -skew-x-6 bg-accent-cyan/70"
                />
              </span>
            </span>
          </h1>
          <p className="animate-rise mt-8 max-w-lg text-lg text-muted-foreground [animation-delay:240ms] md:text-xl">
            Himpunan Mahasiswa Informatika Universitas Andalas.
          </p>
          <div className="animate-rise mt-10 flex flex-wrap gap-3 [animation-delay:320ms]">
            <ArrowButton href={active ? "/organisasi" : "/kabinet"}>
              {active ? "Jelajahi Kepengurusan" : "Lihat Arsip Kabinet"}
            </ArrowButton>
            {hasAbout && (
              <ArrowButton href="/tentang" variant="ghost">
                Mengenal HMIF
              </ArrowButton>
            )}
          </div>
        </div>

        {!photo && (
          <div className="relative hidden lg:col-span-5 lg:block">
            <HexNetwork className="mx-auto w-full max-w-[520px] drop-shadow-[0_30px_60px_rgb(0_134_135/0.18)]" />
          </div>
        )}

        {stats.length > 0 && (
          <dl className="animate-rise grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border [animation-delay:400ms] md:grid-cols-4 lg:col-span-12">
            {stats.map((s) => (
              <div key={s.label} className="bg-surface px-5 py-5 md:px-7 md:py-6">
                <dt className="text-sm font-medium text-muted-foreground">{s.label}</dt>
                <dd className="text-display mt-2 text-5xl md:text-6xl">
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Container>
    </section>
  );
}

function MarqueeRow({ names, copy = false }: { names: string[]; copy?: boolean }) {
  return (
    <ul className={`flex shrink-0 items-center ${copy ? "marquee-copy" : ""}`} aria-hidden={copy || undefined}>
      {names.map((n) => (
        <li key={n} className="flex items-center">
          <span className="text-display whitespace-nowrap px-6 text-4xl md:px-10 md:text-6xl">{n}</span>
          <HexGlyph className="size-6 shrink-0 text-accent-cyan md:size-8" />
        </li>
      ))}
    </ul>
  );
}

function DivisionMarquee({ detail }: { detail: PeriodDetail }) {
  const names = detail.units.filter((u) => u.members.length > 0).map((u) => u.name);
  if (names.length < 3) return null;
  return (
    <section aria-label="Unit kepengurusan aktif" className="marquee overflow-hidden border-y border-border bg-foreground py-7 text-background md:py-9">
      <div className="animate-marquee flex w-max">
        <MarqueeRow names={names} />
        <MarqueeRow names={names} copy />
      </div>
    </section>
  );
}

function ActiveCabinet({ detail, index }: { detail: PeriodDetail; index: string }) {
  const { core } = groupUnits(detail.units);
  const coreMembers = core.flatMap((u) => u.members);
  if (coreMembers.length === 0) return null;
  return (
    <section aria-labelledby="kabinet-aktif" className="py-20 md:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            id="kabinet-aktif"
            index={index}
            title={`Kabinet ${detail.cabinet.name}`}
            description={`Pengurus inti periode ${detail.period.label}.`}
            action={<ArrowButton href="/organisasi" variant="ghost">Seluruh pengurus</ArrowButton>}
          />
        </Reveal>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coreMembers.map((m, i) => (
            <Reveal as="li" key={m.slug + m.title} delay={i * 90} className="relative">
              <MemberCard member={m} index={i + 1} />
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Divisions({ detail, index }: { detail: PeriodDetail; index: string }) {
  const { divisions } = groupUnits(detail.units);
  if (divisions.length === 0) return null;
  return (
    <section aria-labelledby="divisi" className="border-t border-border bg-surface py-20 md:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            id="divisi"
            index={index}
            title="Divisi"
            description={`${divisions.length} divisi menjalankan program kerja periode ${detail.period.label}.`}
          />
        </Reveal>
        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {divisions.map((u, i) => {
            const lead = u.members.find((m) => m.positionKey === "koordinator");
            return (
              <Reveal as="li" key={u.slug} delay={(i % 3) * 90} className="relative">
                <Spotlight className="group flex h-full min-h-[240px] flex-col rounded-3xl border border-border bg-background p-7 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-teal/60">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm font-bold tabular-nums text-accent-text">{pad(i + 1)}</span>
                    <span className="inline-flex size-11 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:rotate-45 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
                      <ArrowUpRight className="size-5" aria-hidden="true" />
                    </span>
                  </div>
                  <Link
                    href={`/divisi/${detail.period.slug}/${u.slug}`} transitionTypes={FORWARD}
                    className="text-display mt-auto pt-10 text-[34px] after:absolute after:inset-0 after:rounded-3xl md:text-4xl"
                  >
                    {u.name}
                  </Link>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {lead ? (
                      <>
                        Koordinator <span className="font-semibold text-foreground">{lead.name}</span>
                      </>
                    ) : null}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{u.members.length} pengurus</p>
                </Spotlight>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

function ArchiveTimeline({ archive, index }: { archive: CabinetArchive[]; index: string }) {
  if (archive.length === 0) return null;
  const rows = archive.flatMap((c) => c.periods.map((p) => ({ cabinet: c, period: p })));
  return (
    <section aria-labelledby="arsip" className="py-20 md:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            id="arsip"
            index={index}
            title="Jejak kabinet"
            description="Setiap kepengurusan tercatat per periode, termasuk yang sudah purna tugas."
            action={<ArrowButton href="/kabinet" variant="ghost">Semua arsip</ArrowButton>}
          />
        </Reveal>
        <ol className="mt-12 border-t border-border">
          {rows.map(({ cabinet, period }, i) => (
            <Reveal as="li" key={period.slug} delay={i * 60} className="relative border-b border-border">
              <div className="group grid items-center gap-3 py-7 transition-colors md:grid-cols-12 md:gap-6 md:py-9">
                <span className="text-display text-outline text-5xl transition-colors duration-300 group-hover:text-accent-cyan md:col-span-4 md:text-7xl">
                  {period.label}
                </span>
                <div className="md:col-span-6">
                  <Link
                    href={`/kabinet/${cabinet.slug}/${period.slug}`} transitionTypes={FORWARD}
                    className="font-heading text-2xl font-extrabold tracking-tight after:absolute after:inset-0 md:text-3xl"
                  >
                    {cabinet.name}
                  </Link>
                  {period.leaders.length > 0 && (
                    <p className="mt-1 text-muted-foreground">
                      {period.leaders.map((l) => l.name).join(" & ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 md:col-span-2 md:justify-end">
                  <StatusBadge status={period.status} />
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-6 text-muted-foreground transition-transform duration-300 group-hover:rotate-45 group-hover:text-foreground"
                  />
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}

function Documentation({ photos }: { photos: GalleryPhoto[] }) {
  return (
    <section aria-labelledby="dokumentasi" className="overflow-hidden py-20 md:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="dokumentasi"
            title="Dokumentasi"
            description="Potret kegiatan HMIF dari album yang sudah diterbitkan."
          />
        </Reveal>
      </Container>
      <div className="mt-12">
        <PhotoMarquee photos={photos} />
      </div>
    </section>
  );
}

function Announcements({ items, index }: { items: ArticleCard[]; index: string }) {
  return (
    <section aria-labelledby="pengumuman" className="border-t border-border py-20 md:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="pengumuman"
            index={index}
            title="Pengumuman"
            description="Informasi terbaru dari HMIF."
            action={<ArrowButton href="/berita?jenis=pengumuman" variant="ghost">Semua pengumuman</ArrowButton>}
          />
        </Reveal>
        <ul className="mt-12 grid gap-4 md:grid-cols-2">
          {items.map((item, i) => (
            <Reveal as="li" key={item.slug} delay={i * 80} className="relative">
              <AnnouncementCard item={item} />
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function News({ items, index }: { items: ArticleCard[]; index: string }) {
  const [first, ...rest] = items;
  return (
    <section aria-labelledby="berita" className="border-t border-border bg-surface py-20 md:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="berita"
            index={index}
            title="Berita & Artikel"
            description="Kabar kegiatan, artikel, dan publikasi HMIF."
            action={<ArrowButton href="/berita" variant="ghost">Semua berita</ArrowButton>}
          />
        </Reveal>
        <ul className="mt-12 grid gap-4 lg:grid-cols-3">
          <Reveal as="li" className="relative lg:col-span-2 lg:row-span-2">
            <ArticleCardView item={first} featured />
          </Reveal>
          {rest.map((item, i) => (
            <Reveal as="li" key={item.slug} delay={(i + 1) * 90} className="relative">
              <ArticleCardView item={item} />
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Achievements({ items, index }: { items: ArticleCard[]; index: string }) {
  return (
    <section aria-labelledby="prestasi" className="relative isolate overflow-hidden border-t border-border py-20 md:py-28">
      <div aria-hidden="true" className="absolute -left-40 top-10 -z-10 size-[520px] rotate-12 rounded-[96px] bg-accent-gold/10" />
      <Container>
        <Reveal>
          <SectionHeading
            id="prestasi"
            index={index}
            title="Prestasi"
            description="Capaian mahasiswa dan pengurus Informatika Universitas Andalas."
            action={
              <ArrowButton href={`/berita?kategori=${ACHIEVEMENT_CATEGORY}`} variant="ghost">
                Semua prestasi
              </ArrowButton>
            }
          />
        </Reveal>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <Reveal as="li" key={item.slug} delay={i * 90} className="relative">
              <AchievementCard item={item} index={i + 1} />
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Gallery({ albums, index }: { albums: AlbumCard[]; index: string }) {
  return (
    <section aria-labelledby="galeri" className="border-t border-border py-20 md:py-28">
      <Container>
        <Reveal>
          <SectionHeading id="galeri" index={index} title="Galeri" description="Album dokumentasi kegiatan HMIF." />
        </Reveal>
        <Reveal className="mt-12">
          <AlbumGrid albums={albums} />
        </Reveal>
      </Container>
    </section>
  );
}

function Location({ index }: { index: string }) {
  return (
    <section aria-labelledby="lokasi" className="border-t border-border py-20 md:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="lokasi"
            index={index}
            title="Lokasi"
            description="HMIF berkegiatan di Fakultas Teknologi Informasi, Kampus Universitas Andalas Limau Manis."
          />
        </Reveal>
        <Reveal className="mt-12">
          <LocationMap />
        </Reveal>
      </Container>
    </section>
  );
}

function ClosingBand({ site }: { site: SiteData }) {
  return (
    <section className="px-4 pb-20 sm:px-5 md:px-8 md:pb-28 lg:px-10">
      <Reveal className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[36px] bg-[#1a2b57] px-6 py-16 text-white ring-1 ring-white/10 md:px-14 md:py-24 dark:bg-[#192747]">
        <div className="pointer-events-none absolute -right-24 -top-20 w-[420px] opacity-30 [--foreground:#ffffff] [--primary:#101a33] md:-right-10 md:w-[520px]">
          <HexNetwork />
        </div>
        <Eyebrow>
          <span className="text-accent-cyan">HMIF Universitas Andalas</span>
        </Eyebrow>
        <p className="text-display relative mt-6 max-w-3xl text-[44px] md:text-7xl">
          Kenali orang-orang di balik himpunan.
        </p>
        <div className="relative mt-10 flex flex-wrap gap-3 [&_a]:bg-white [&_a]:text-[#1a2b57]">
          <ArrowButton href={site.activePeriod ? "/organisasi" : "/kabinet"}>
            {site.activePeriod ? "Lihat kepengurusan" : "Lihat arsip"}
          </ArrowButton>
        </div>
      </Reveal>
    </section>
  );
}

export default async function HomePage() {
  const [site, archive, announcements, news, achievements, albums, photos] = await Promise.all([
    getSite(),
    getCabinetArchive(),
    getArticles({ type: "announcement", limit: 4 }),
    getArticles({ excludeCategory: ACHIEVEMENT_CATEGORY, limit: 7 }),
    getArticles({ category: ACHIEVEMENT_CATEGORY, limit: 6 }),
    getAlbums(5),
    getGalleryPhotos(14),
  ]);
  const detail = site.activePeriod
    ? await getPeriodDetail(site.activePeriod.cabinetSlug, site.activePeriod.slug)
    : null;

  // Berita tidak mengulang pengumuman yang sudah tampil di section sendiri.
  const newsItems = news.items.filter((n) => n.type !== "announcement").slice(0, 6);
  let n = 0;
  const next = () => String(++n).padStart(2, "0");

  return (
    <PageTransition>
      <>
        <Hero site={site} archive={archive} detail={detail} />
        {detail && <DivisionMarquee detail={detail} />}
        {photos.length >= 4 && <Documentation photos={photos} />}
        {detail && <ActiveCabinet detail={detail} index={next()} />}
        {announcements.items.length > 0 && <Announcements items={announcements.items} index={next()} />}
        {newsItems.length > 0 && <News items={newsItems} index={next()} />}
        {achievements.items.length > 0 && <Achievements items={achievements.items} index={next()} />}
        {detail && <Divisions detail={detail} index={next()} />}
        {albums.length > 0 && <Gallery albums={albums} index={next()} />}
        <ArchiveTimeline archive={archive} index={next()} />
        <Location index={next()} />
        <ClosingBand site={site} />
      </>
    </PageTransition>
  );
}
