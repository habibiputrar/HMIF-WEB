/**
 * Pemetaan sumber roster ke struktur database.
 * Data kabinet dan periode internal harus dikonfigurasi lokal, tidak di-commit.
 */

export type PeriodStatus = "draft" | "archived";
export type UnitKind = "core" | "dpp" | "division";

export interface PeriodTarget {
  label: string;
  slug: string;
  /** Status awal saat dibuat impor. Periode aktif ditetapkan admin lewat activate_period. */
  status: PeriodStatus;
}

export interface CabinetMapping {
  /** Nama sheet sekaligus nilai kolom "Kabinet" yang diharapkan. */
  name: string;
  slug: string;
  /** Label kolom "Periode" yang diterima dari spreadsheet. */
  sourcePeriodLabels: string[];
  /**
   * Periode tujuan. Lebih dari satu berarti setiap baris dicatat di semua periode.
   * Boedi Oetomo: keputusan pengguna 6 Des 2026, 24 pengurus menjabat utuh di dua periode.
   */
  periods: PeriodTarget[];
}

// Daftar kabinet dan periode sengaja tidak disimpan pada repository publik.
// Isi melalui konfigurasi lokal privat sebelum menjalankan impor roster.
export const CABINETS: CabinetMapping[] = [];

/** Sheet yang bukan data penugasan. */
export const NON_ROSTER_SHEETS: string[] = [];

export function normalizeKey(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[.]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface UnitResolution {
  slug: string;
  kind: UnitKind;
}

const UNIT_RULES: { test: (k: string) => boolean; slug: string; kind: UnitKind }[] = [
  { test: (k) => k === "pengurus inti", slug: "pengurus-inti", kind: "core" },
  { test: (k) => k === "dpp" || k.startsWith("dewan penasihat pengurus"), slug: "dpp", kind: "dpp" },
  { test: (k) => k === "hrd" || k === "human resource development (hrd)", slug: "hrd", kind: "division" },
  // Nama historis dipertahankan: Public Relation tidak otomatis menjadi Eksternal.
  { test: (k) => k === "public relation" || k === "public relations", slug: "public-relation", kind: "division" },
  { test: (k) => k === "infomed" || k === "information and media (infomed)", slug: "infomed", kind: "division" },
  { test: (k) => k === "entrepreneur" || k === "enterpreneur", slug: "entrepreneur", kind: "division" },
  { test: (k) => k === "internal", slug: "internal", kind: "division" },
  { test: (k) => k === "eksternal", slug: "eksternal", kind: "division" },
  {
    test: (k) => k === "adkesma" || k === "advokasi dan kesejahteraan mahasiswa (adkesma)",
    slug: "adkesma",
    kind: "division",
  },
  { test: (k) => k === "advance" || k === "advocacy and assistance (advance)", slug: "advance", kind: "division" },
];

export function resolveUnit(divisi: string): UnitResolution | null {
  const key = normalizeKey(divisi);
  const rule = UNIT_RULES.find((r) => r.test(key));
  return rule ? { slug: rule.slug, kind: rule.kind } : null;
}

/** Kunci jabatan kanonik (lihat migration 010). Label asli tetap di historical_title. */
export function resolvePosition(jabatan: string, unitKind: UnitKind): string | null {
  const key = normalizeKey(jabatan).replace(/\s*\((kahim|wakahim)\)\s*$/, "");

  switch (key) {
    case "ketua himpunan":
      return "ketua_himpunan";
    case "wakil ketua himpunan":
      return "wakil_ketua_himpunan";
    case "sekretaris umum":
      return "sekretaris_umum";
    case "bendahara umum":
      return "bendahara_umum";
    case "sekretaris":
      return unitKind === "core" ? "sekretaris_umum" : "sekretaris";
    case "bendahara":
      return unitKind === "core" ? "bendahara_umum" : "bendahara";
    case "ketua dpp":
    case "koordinator dpp":
      return "ketua_dpp";
    case "wakil koordinator dpp":
    case "wakil ketua dpp":
      return "wakil_ketua_dpp";
    case "staf dpp":
    case "anggota dpp":
      return "anggota_dpp";
    case "staf":
    case "anggota":
      return unitKind === "dpp" ? "anggota_dpp" : "staf";
    case "koordinator":
    case "ketua divisi":
      return unitKind === "dpp" ? "ketua_dpp" : "koordinator";
    case "sekretaris bendahara":
      return "sekretaris_bendahara";
    default:
      return null;
  }
}

/** Urutan tampil jabatan; sama dengan display_rank di migration 010. */
export const POSITION_RANK: Record<string, number> = {
  ketua_himpunan: 10,
  wakil_ketua_himpunan: 20,
  sekretaris_umum: 30,
  bendahara_umum: 40,
  ketua_dpp: 50,
  wakil_ketua_dpp: 55,
  anggota_dpp: 60,
  koordinator: 70,
  sekretaris_bendahara: 80,
  sekretaris: 82,
  bendahara: 84,
  staf: 90,
};

export type VerificationStatus = "unverified" | "pddikti_matched" | "verified" | "needs_review" | "not_found";

/** Hasil pencarian PDDikti bukan bukti independen setara profil, jadi "pddikti_matched". */
export function resolveVerification(status: string): VerificationStatus {
  const key = normalizeKey(status);
  if (key === "terverifikasi pddikti") return "pddikti_matched";
  if (key.startsWith("perlu konfirmasi")) return "needs_review";
  if (key.startsWith("belum ditemukan")) return "not_found";
  if (key === "") return "unverified";
  return "needs_review";
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}
