import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { callPublicRpc } from "@/lib/data/public-rpc";

/** Konten publik (snapshot terbit). Tag: content, articles, albums, article:{slug}. */

export type ArticleType = "news" | "article" | "announcement" | "opportunity";

export interface PublicCover {
  key: string;
  alt: string | null;
  width?: number | null;
  height?: number | null;
}

export interface ArticleCard {
  slug: string;
  title: string;
  summary: string | null;
  publishedAt: string;
  type: ArticleType;
  period: string;
  unit: string | null;
  cover: PublicCover | null;
  categories: { name: string; slug: string }[];
}

export interface ArticleDetail extends ArticleCard {
  body: { blocks?: ContentBlock[] } | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "source"; label: string; url: string };

export interface AlbumCard {
  slug: string;
  title: string;
  summary: string | null;
  publishedAt: string;
  period: string;
  photoCount: number;
  cover: PublicCover | null;
}

export interface GalleryPhoto {
  key: string;
  alt: string | null;
  caption: string | null;
  credit: string | null;
  width: number | null;
  height: number | null;
  album: string;
  albumSlug: string;
}

export const ARTICLE_TYPE_LABEL: Record<ArticleType, string> = {
  news: "Berita",
  article: "Artikel",
  announcement: "Pengumuman",
  opportunity: "Peluang",
};

/** Kategori yang ditampilkan sebagai section Prestasi tersendiri. */
export const ACHIEVEMENT_CATEGORY = "prestasi";

export async function getArticles(options: {
  type?: ArticleType;
  category?: string;
  excludeCategory?: string;
  limit?: number;
  offset?: number;
}): Promise<{ total: number; items: ArticleCard[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "articles");
  const data = await callPublicRpc<{ total: number; items: ArticleCard[] }>("public_articles", {
    type: options.type ?? null,
    category: options.category ?? null,
    exclude_category: options.excludeCategory ?? null,
    limit: options.limit ?? 6,
    offset: options.offset ?? 0,
  });
  return data ?? { total: 0, items: [] };
}

export async function getArticle(slug: string): Promise<ArticleDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", `article:${slug}`);
  return callPublicRpc<ArticleDetail>("public_article", { slug });
}

export async function getAlbums(limit = 6): Promise<AlbumCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "albums");
  return (await callPublicRpc<AlbumCard[]>("public_albums", { limit })) ?? [];
}

export async function getGalleryPhotos(limit = 12): Promise<GalleryPhoto[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", "albums");
  return (await callPublicRpc<GalleryPhoto[]>("public_gallery_photos", { limit })) ?? [];
}

const DATE = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const DATE_SHORT = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", timeZone: "Asia/Jakarta" });

export function formatDate(iso: string) {
  return DATE.format(new Date(iso));
}

export function formatDateParts(iso: string) {
  const parts = DATE_SHORT.formatToParts(new Date(iso));
  return {
    day: parts.find((p) => p.type === "day")?.value ?? "",
    month: parts.find((p) => p.type === "month")?.value.replace(".", "") ?? "",
    year: new Date(iso).getFullYear(),
  };
}
