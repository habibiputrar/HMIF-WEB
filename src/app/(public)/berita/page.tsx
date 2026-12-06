import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCardView } from "@/components/editorial/content-cards";
import { Container, PageHeader } from "@/components/editorial/primitives";
import { Reveal } from "@/components/motion/reveal";
import { ACHIEVEMENT_CATEGORY, getArticles, type ArticleType } from "@/features/content/public-content";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: "Berita & Artikel",
  description: "Berita, artikel, pengumuman, peluang, dan prestasi HMIF Universitas Andalas.",
};

const PAGE_SIZE = 9;

// Filter di query string (02-routing): nilai tidak dikenal dinormalisasi ke "semua".
const FILTERS: { key: string; label: string; type?: ArticleType; category?: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "berita", label: "Berita", type: "news" },
  { key: "artikel", label: "Artikel", type: "article" },
  { key: "pengumuman", label: "Pengumuman", type: "announcement" },
  { key: "peluang", label: "Peluang", type: "opportunity" },
  { key: ACHIEVEMENT_CATEGORY, label: "Prestasi", category: ACHIEVEMENT_CATEGORY },
];

type Props = PageProps<"/berita">;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function NewsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const key = first(sp.kategori) === ACHIEVEMENT_CATEGORY ? ACHIEVEMENT_CATEGORY : (first(sp.jenis) ?? "semua");
  const filter = FILTERS.find((f) => f.key === key) ?? FILTERS[0];
  const page = Math.max(1, Math.min(500, Number.parseInt(first(sp.halaman) ?? "1", 10) || 1));

  const { total, items } = await getArticles({
    type: filter.type,
    category: filter.category,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const hrefFor = (f: (typeof FILTERS)[number], p = 1) => {
    const params = new URLSearchParams();
    if (f.category) params.set("kategori", f.category);
    else if (f.key !== "semua") params.set("jenis", f.key);
    if (p > 1) params.set("halaman", String(p));
    const q = params.toString();
    return q ? `/berita?${q}` : "/berita";
  };

  return (
    <Container className="py-12 md:py-16">
      <nav aria-label="Jenis publikasi">
        <ul className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const current = f.key === filter.key;
            return (
              <li key={f.key}>
                <Link
                  href={hrefFor(f)}
                  aria-current={current ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold transition-colors ${
                    current ? "border-foreground bg-foreground text-background" : "border-border bg-surface hover:border-foreground"
                  }`}
                >
                  {f.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
        {total} publikasi{filter.key !== "semua" ? ` dalam ${filter.label}` : ""}
      </p>

      {items.length === 0 ? (
        <p className="mt-10 text-lg text-muted-foreground">Belum ada publikasi untuk filter ini.</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <Reveal as="li" key={item.slug} delay={(i % 3) * 80} className="relative">
              <ArticleCardView item={item} />
            </Reveal>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Halaman" className="mt-12 flex flex-wrap items-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={hrefFor(filter, p)}
              aria-current={p === page ? "page" : undefined}
              className={`inline-flex size-11 items-center justify-center rounded-full border text-sm font-bold ${
                p === page ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"
              }`}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </Container>
  );
}

export default function BeritaPage(props: Props) {
  return (
    <PageTransition>
      <>
        <PageHeader
          title="Berita & Artikel"
          breadcrumbs={[{ href: "/", label: "Beranda" }, { label: "Berita" }]}
          description="Kabar kegiatan, pengumuman, peluang, dan prestasi dari HMIF Universitas Andalas."
        />
        <Suspense
          fallback={
            <Container className="py-16">
              <p className="text-muted-foreground">Memuat publikasi</p>
            </Container>
          }
        >
          <NewsList searchParams={props.searchParams} />
        </Suspense>
      </>
    </PageTransition>
  );
}
