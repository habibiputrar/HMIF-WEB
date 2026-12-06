import { ArrowUpRight, Megaphone, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Spotlight } from "@/components/motion/spotlight";
import {
  ARTICLE_TYPE_LABEL,
  formatDate,
  formatDateParts,
  type AlbumCard,
  type ArticleCard,
  type GalleryPhoto,
} from "@/features/content/public-content";
import { publicMediaUrl } from "@/lib/data/public-rpc";
import { FORWARD } from "@/components/motion/page-transition";

/** Kartu pengumuman: tanggal besar di kiri, judul tegas. */
export function AnnouncementCard({ item }: { item: ArticleCard }) {
  const d = formatDateParts(item.publishedAt);
  return (
    <Spotlight className="group relative flex h-full gap-5 rounded-3xl border border-border bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-gold/70">
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-accent-gold/15 py-3 text-center">
        <span className="text-display text-3xl">{d.day}</span>
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{d.month}</span>
      </div>
      <div className="min-w-0">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
          <Megaphone className="size-3.5" aria-hidden="true" />
          {ARTICLE_TYPE_LABEL[item.type]}
        </p>
        <Link
          href={`/berita/${item.slug}`} transitionTypes={FORWARD}
          className="mt-2 block font-heading text-xl font-extrabold leading-snug tracking-tight after:absolute after:inset-0 after:rounded-3xl"
        >
          {item.title}
        </Link>
        {item.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>}
      </div>
    </Spotlight>
  );
}

/** Kartu berita/artikel. Dengan cover: kartu foto. Tanpa cover: kartu teks (utama: panel navy). */
export function ArticleCardView({ item, featured = false }: { item: ArticleCard; featured?: boolean }) {
  const cover = publicMediaUrl(item.cover?.key);
  const meta = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-full bg-accent-cyan px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#101a33]">
        {ARTICLE_TYPE_LABEL[item.type]}
      </span>
      <span className="text-xs font-bold uppercase tracking-[0.12em] opacity-75">{formatDate(item.publishedAt)}</span>
    </div>
  );
  const footer = (
    <div className="mt-auto flex items-center justify-between pt-8 text-sm opacity-80">
      <span>{item.unit ?? `Periode ${item.period}`}</span>
      <ArrowUpRight aria-hidden="true" className="size-5 transition-transform duration-300 group-hover:rotate-45" />
    </div>
  );

  if (!cover && featured) {
    return (
      <div className="group relative isolate flex h-full min-h-[420px] flex-col overflow-hidden rounded-3xl bg-[#1a2b57] p-7 text-white transition-transform duration-300 hover:-translate-y-1 md:p-10 dark:bg-[#192747] dark:ring-1 dark:ring-white/10">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10 opacity-40 [--foreground:#ffffff]" />
        <div aria-hidden="true" className="absolute -bottom-24 -right-16 -z-10 size-80 rotate-12 rounded-[64px] border-2 border-accent-cyan/40" />
        {meta}
        <Link
          href={`/berita/${item.slug}`} transitionTypes={FORWARD}
          className="text-display mt-auto pt-16 text-4xl after:absolute after:inset-0 after:rounded-3xl md:text-5xl lg:text-6xl"
        >
          {item.title}
        </Link>
        {item.summary && <p className="mt-5 max-w-xl text-lg text-white/80">{item.summary}</p>}
        {footer}
      </div>
    );
  }

  return (
    <Spotlight className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-teal/60">
      {cover && (
        <div className={`relative overflow-hidden ${featured ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
          <Image
            src={cover}
            alt={item.cover?.alt ?? ""}
            fill
            sizes={featured ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 30vw, 100vw"}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 md:p-7">
        {!cover && <span aria-hidden="true" className="mb-6 h-1 w-12 rounded-full bg-accent-teal" />}
        <div className="text-accent-text">{meta}</div>
        <Link
          href={`/berita/${item.slug}`} transitionTypes={FORWARD}
          className={`mt-4 font-heading font-extrabold leading-snug tracking-tight after:absolute after:inset-0 after:rounded-3xl ${
            featured ? "text-2xl md:text-3xl" : "text-xl md:text-[22px]"
          }`}
        >
          {item.title}
        </Link>
        {item.summary && <p className="mt-3 line-clamp-3 text-muted-foreground">{item.summary}</p>}
        <div className="text-muted-foreground group-hover:text-foreground">{footer}</div>
      </div>
    </Spotlight>
  );
}

/** Kartu prestasi: trofi, judul pencapaian, periode. */
export function AchievementCard({ item, index }: { item: ArticleCard; index: number }) {
  const cover = publicMediaUrl(item.cover?.key);
  return (
    <Spotlight className="group relative flex h-full flex-col rounded-3xl border border-border bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-gold/70">
      <div className="flex items-start justify-between">
        {cover ? (
          <Image src={cover} alt={item.cover?.alt ?? ""} width={80} height={80} className="size-20 rounded-2xl object-cover" />
        ) : (
          <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-accent-gold text-[#101a33]">
            <Trophy className="size-8" aria-hidden="true" />
          </span>
        )}
        <span className="font-heading text-sm font-bold tabular-nums text-muted-foreground">
          {String(index).padStart(2, "0")}
        </span>
      </div>
      <Link
        href={`/berita/${item.slug}`} transitionTypes={FORWARD}
        className="mt-8 font-heading text-xl font-extrabold leading-snug tracking-tight after:absolute after:inset-0 after:rounded-3xl"
      >
        {item.title}
      </Link>
      {item.summary && <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{item.summary}</p>}
      <p className="mt-auto pt-6 text-xs font-bold uppercase tracking-[0.12em] text-accent-text">Periode {item.period}</p>
    </Spotlight>
  );
}

/** Strip foto dokumentasi yang bergulir (hanya foto asli berizin dari album terbit). */
export function PhotoMarquee({ photos }: { photos: GalleryPhoto[] }) {
  const Row = photos.map((p, i) => ({ p, i }));
  const render = (copy: boolean) => (
    <ul className={`flex shrink-0 gap-4 pr-4 ${copy ? "marquee-copy" : ""}`} aria-hidden={copy || undefined}>
      {Row.map(({ p, i }) => (
        <li
          key={`${p.key}-${i}`}
          className={`relative h-56 shrink-0 overflow-hidden rounded-3xl md:h-72 ${i % 3 === 1 ? "w-56 md:w-72" : "w-80 md:w-[420px]"}`}
        >
          <Image
            src={publicMediaUrl(p.key) ?? ""}
            alt={copy ? "" : (p.alt ?? p.caption ?? "")}
            fill
            sizes="420px"
            className="object-cover"
          />
          {p.caption && !copy && (
            <span className="absolute inset-x-3 bottom-3 rounded-xl bg-black/55 px-3 py-2 text-xs font-medium text-white backdrop-blur">
              {p.caption}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee overflow-hidden">
      <div className="animate-marquee flex w-max">
        {render(false)}
        {render(true)}
      </div>
    </div>
  );
}

/** Grid album: kartu pertama lebih besar. */
export function AlbumGrid({ albums }: { albums: AlbumCard[] }) {
  return (
    <ul className="grid auto-rows-[220px] gap-4 md:grid-cols-4 md:auto-rows-[240px]">
      {albums.map((a, i) => {
        const cover = publicMediaUrl(a.cover?.key);
        return (
          <li
            key={a.slug}
            className={`group relative overflow-hidden rounded-3xl bg-surface-muted ${i === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
          >
            {cover && (
              <Image
                src={cover}
                alt={a.cover?.alt ?? ""}
                fill
                sizes={i === 0 ? "50vw" : "25vw"}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/80">
                {a.photoCount} foto / {a.period}
              </p>
              <p className={`mt-1 font-heading font-extrabold leading-tight ${i === 0 ? "text-2xl md:text-3xl" : "text-lg"}`}>
                {a.title}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
