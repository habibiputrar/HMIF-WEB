import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { callPublicRpc } from "@/lib/data/public-rpc";

/**
 * Data publik organisasi. Di-cache dan diberi tag sesuai 01-arsitektur:
 * site, active-period, cabinet:{slug}, person:{slug}. Setelah publish atau
 * pergantian periode, server memanggil revalidateTag(tag, 'max').
 */

export interface PublicImage {
  key: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface SiteData {
  settings: {
    logo: string | null;
    heroDesktop: PublicImage | null;
    heroMobile: PublicImage | null;
    heroFocalPoint: { x: number; y: number } | null;
    overlayStrength: number | null;
    contacts: Record<string, string>;
    theme: { mode?: string };
    homeSections: unknown[];
  } | null;
  flags: Record<string, boolean>;
  activePeriod: { label: string; slug: string; cabinetName: string; cabinetSlug: string } | null;
  pages: { slug: string; title: string }[];
  content?: { articles: number; albums: number };
}

export interface PublicMember {
  name: string;
  slug: string;
  photo: string | null;
  title: string;
  positionKey: string;
  rank: number;
}

export interface PublicUnit {
  name: string;
  slug: string;
  kind: "core" | "dpp" | "division";
  description: string | null;
  members: PublicMember[];
}

export interface PeriodDetail {
  cabinet: { name: string; slug: string; description: string | null };
  period: {
    label: string;
    slug: string;
    status: "active" | "archived";
    startsOn: string | null;
    endsOn: string | null;
    vision: string | null;
    mission: string | null;
  };
  siblings: { label: string; slug: string }[];
  units: PublicUnit[];
}

export interface CabinetArchive {
  name: string;
  slug: string;
  description: string | null;
  periods: {
    label: string;
    slug: string;
    status: "active" | "archived";
    startsOn: string | null;
    endsOn: string | null;
    memberCount: number;
    leaders: { name: string; slug: string; title: string }[];
  }[];
}

export interface UnitDetail {
  cabinet: { name: string; slug: string };
  period: { label: string; slug: string; status: "active" | "archived" };
  unit: { name: string; slug: string; kind: PublicUnit["kind"]; description: string | null };
  members: PublicMember[];
}

export interface PersonProfile {
  name: string;
  slug: string;
  bio: string | null;
  photo: string | null;
  history: {
    cabinetName: string;
    cabinetSlug: string;
    periodLabel: string;
    periodSlug: string;
    periodStatus: "active" | "archived";
    unitName: string;
    unitSlug: string;
    title: string;
  }[];
}

export interface SitePage {
  slug: string;
  title: string;
  body: { blocks?: { type: string; text?: string; items?: string[] }[] } | null;
  publishedAt: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  category: string;
}

export async function getSite(): Promise<SiteData> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", "active-period");
  const data = await callPublicRpc<SiteData>("public_site");
  return data ?? { settings: null, flags: {}, activePeriod: null, pages: [] };
}

export async function getCabinetArchive(): Promise<CabinetArchive[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", "active-period", "cabinets");
  return (await callPublicRpc<CabinetArchive[]>("public_periods")) ?? [];
}

export async function getPeriodDetail(cabinetSlug: string, periodSlug: string): Promise<PeriodDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", "active-period", `cabinet:${cabinetSlug}`);
  return callPublicRpc<PeriodDetail>("public_period_detail", { cabinet_slug: cabinetSlug, period_slug: periodSlug });
}

export async function getUnitDetail(periodSlug: string, unitSlug: string): Promise<UnitDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", "active-period", `period:${periodSlug}`);
  return callPublicRpc<UnitDetail>("public_unit", { period_slug: periodSlug, unit_slug: unitSlug });
}

export async function getPersonProfile(slug: string): Promise<PersonProfile | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", `person:${slug}`);
  return callPublicRpc<PersonProfile>("public_person", { slug });
}

export async function getSitePage(slug: string): Promise<SitePage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", `page:${slug}`);
  return callPublicRpc<SitePage>("public_site_page", { slug });
}

export async function getFaq(): Promise<FaqItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("site", "faq");
  return (await callPublicRpc<FaqItem[]>("public_faq")) ?? [];
}

const CONTACT_LABELS: Record<string, string> = {
  email: "Email",
  whatsapp: "WhatsApp",
  line: "LINE",
  address: "Alamat",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

/** Kunci yang ditampilkan sebagai media sosial (sisanya kontak langsung). */
export const SOCIAL_KEYS = new Set(["instagram", "tiktok", "youtube", "linkedin"]);

/** Hanya kunci kontak yang dikenal; nilai berupa teks/URL yang sudah diverifikasi admin. */
export function publicContacts(site: SiteData): { key: string; label: string; value: string; href: string | null }[] {
  const contacts = site.settings?.contacts ?? {};
  return Object.entries(contacts)
    .filter(([key, value]) => key in CONTACT_LABELS && typeof value === "string" && value.trim() !== "")
    .map(([key, value]) => {
      let href: string | null = null;
      if (key === "email") href = `mailto:${value}`;
      else if (/^https:\/\//.test(value)) href = value;
      else if (key === "instagram" && /^@?[a-z0-9._]{1,30}$/i.test(value)) href = `https://www.instagram.com/${value.replace(/^@/, "")}/`;
      return { key, label: CONTACT_LABELS[key], value, href };
    });
}

/** Unit inti dulu, lalu DPP, lalu divisi (urutan administratif dari data). */
export function groupUnits(units: PublicUnit[]) {
  return {
    core: units.filter((u) => u.kind === "core"),
    dpp: units.filter((u) => u.kind === "dpp"),
    divisions: units.filter((u) => u.kind === "division"),
  };
}
