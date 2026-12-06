import "server-only";
import type { SiteData } from "@/features/organization/public-data";
import type { NavItem } from "./nav";

/**
 * Menu hanya berisi halaman yang benar-benar ada datanya (02-routing-dan-navigasi:
 * menu yang belum disahkan atau nonaktif tidak ditampilkan).
 */
export function buildNav(site: SiteData): NavItem[] {
  const pages = new Set(site.pages.map((p) => p.slug));
  const items: NavItem[] = [{ href: "/", label: "Beranda" }];
  if (pages.has("tentang")) items.push({ href: "/tentang", label: "Tentang" });
  if (site.activePeriod) items.push({ href: "/organisasi", label: "Kepengurusan" });
  items.push({ href: "/kabinet", label: "Arsip Kabinet" });
  if ((site.content?.articles ?? 0) > 0) items.push({ href: "/berita", label: "Berita" });
  items.push({ href: "/kontak", label: "Kontak" });
  return items;
}
