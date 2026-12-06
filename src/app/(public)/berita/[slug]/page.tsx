import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleCardView } from "@/components/editorial/content-cards";
import { ArrowButton, Breadcrumbs, Chip, Container, SectionHeading } from "@/components/editorial/primitives";
import {
  ARTICLE_TYPE_LABEL,
  formatDate,
  getArticle,
  getArticles,
  type ContentBlock,
} from "@/features/content/public-content";
import { publicMediaUrl } from "@/lib/data/public-rpc";
import { PageTransition } from "@/components/motion/page-transition";

type Props = PageProps<"/berita/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return { title: "Publikasi tidak ditemukan" };
  const cover = publicMediaUrl(article.cover?.key);
  return {
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.summary ?? undefined,
    openGraph: cover ? { images: [{ url: cover, alt: article.cover?.alt ?? "" }] } : undefined,
  };
}

/** Isi artikel dari blok terstruktur; tidak ada HTML mentah yang dieksekusi. */
function ArticleBody({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="max-w-[68ch] space-y-5 text-[17px] leading-relaxed">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return (
              <h2 key={i} className="pt-4 font-heading text-2xl font-extrabold tracking-tight">
                {block.text}
              </h2>
            );
          case "paragraph":
            return <p key={i}>{block.text}</p>;
          case "list":
            return (
              <ul key={i} className="space-y-2">
                {block.items.map((item, j) => (
                  <li key={j} className="border-l-2 border-accent-teal pl-4">
                    {item}
                  </li>
                ))}
              </ul>
            );
          case "source":
            return /^https:\/\//.test(block.url) ? (
              <p key={i} className="pt-2 text-sm text-muted-foreground">
                Sumber:{" "}
                <a href={block.url} rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-link underline-offset-4 hover:underline">
                  {block.label}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </p>
            ) : null;
          default:
            return null;
        }
      })}
    </div>
  );
}

async function ArticleContent({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  const cover = publicMediaUrl(article.cover?.key);
  const related = (await getArticles({ type: article.type, limit: 4 })).items.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <>
      <header className="relative isolate -mt-[72px] overflow-hidden border-b border-border pt-[72px]">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
        <Container className="pb-12 pt-8 md:pb-16 md:pt-12">
          <Breadcrumbs items={[{ href: "/", label: "Beranda" }, { href: "/berita", label: "Berita" }, { label: article.title }]} />
          <div className="animate-rise mt-8 flex flex-wrap gap-2">
            <Chip tone="solid">{ARTICLE_TYPE_LABEL[article.type]}</Chip>
            {article.categories.map((c) => (
              <Chip key={c.slug} tone="accent">
                {c.name}
              </Chip>
            ))}
            <Chip>{formatDate(article.publishedAt)}</Chip>
          </div>
          <h1 className="text-display animate-rise mt-6 max-w-5xl text-[40px] [animation-delay:80ms] sm:text-5xl md:text-6xl">
            {article.title}
          </h1>
          {article.summary && (
            <p className="animate-rise mt-6 max-w-2xl text-lg text-muted-foreground [animation-delay:160ms]">{article.summary}</p>
          )}
          <p className="mt-6 text-sm text-muted-foreground">
            {article.unit ? `${article.unit}, ` : ""}periode {article.period}
          </p>
        </Container>
      </header>

      <Container className="py-12 md:py-16">
        {cover && (
          <figure className="mb-12 overflow-hidden rounded-3xl">
            <Image
              src={cover}
              alt={article.cover?.alt ?? ""}
              width={article.cover?.width ?? 1600}
              height={article.cover?.height ?? 900}
              sizes="(min-width: 1240px) 1160px, 100vw"
              className="h-auto w-full"
              priority
            />
          </figure>
        )}
        <ArticleBody blocks={article.body?.blocks ?? []} />
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="terkait" className="border-t border-border bg-surface py-16 md:py-24">
          <Container>
            <SectionHeading id="terkait" title="Publikasi terkait" action={<ArrowButton href="/berita" variant="ghost">Semua berita</ArrowButton>} />
            <ul className="mt-10 grid gap-4 md:grid-cols-3">
              {related.map((item) => (
                <li key={item.slug} className="relative">
                  <ArticleCardView item={item} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  );
}

export default function ArticlePage(props: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <Container className="py-16">
            <p className="text-muted-foreground">Memuat publikasi</p>
          </Container>
        }
      >
        <ArticleContent params={props.params} />
      </Suspense>
    </PageTransition>
  );
}
