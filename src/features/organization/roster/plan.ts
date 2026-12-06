import {
  CABINETS,
  POSITION_RANK,
  normalizeKey,
  resolvePosition,
  resolveUnit,
  resolveVerification,
  slugify,
  type CabinetMapping,
  type PeriodTarget,
  type UnitKind,
  type VerificationStatus,
} from "./mapping";
import type { RawRosterRow } from "./parse";

/**
 * Rencana impor murni (tanpa I/O). Dipakai dry-run dan commit.
 * Aturan identitas (04-impor-dan-provenance):
 *   - satu orang = satu NIM terverifikasi; baris dengan NIM sama digabung,
 *   - ejaan berbeda untuk NIM sama -> nama terpanjang dipakai + review name_mismatch,
 *   - nama sama dengan NIM berbeda TIDAK digabung -> review possible_duplicate,
 *   - baris identik dilewati dengan alasan.
 */

export interface PlannedPerson {
  nim: string;
  fullName: string;
  nameVariants: string[];
  verification: VerificationStatus;
  sourceUrl: string | null;
  pddiktiName: string | null;
  notes: string | null;
  slug: string;
}

export interface PlannedUnit {
  periodSlug: string;
  slug: string;
  kind: UnitKind;
  name: string;
  displayOrder: number;
}

export interface PlannedMembership {
  nim: string;
  periodSlug: string;
  unitSlug: string;
  positionKey: string;
  historicalTitle: string;
  sortOrder: number;
  source: { sheet: string; rowNumber: number };
}

export interface PlannedReview {
  nim: string | null;
  reason: "name_mismatch" | "possible_duplicate" | "missing_nim";
  /** Hanya nama dan referensi baris, tanpa NIM. */
  detail: Record<string, unknown>;
}

export type RowState = "valid" | "skipped_identical" | "rejected";

export interface RowOutcome {
  sheet: string;
  rowNumber: number;
  state: RowState;
  message: string | null;
}

export interface ImportPlan {
  cabinets: CabinetMapping[];
  periods: (PeriodTarget & { cabinetSlug: string })[];
  units: PlannedUnit[];
  persons: PlannedPerson[];
  memberships: PlannedMembership[];
  reviews: PlannedReview[];
  rows: RowOutcome[];
  /** Kesalahan yang menghalangi commit. */
  errors: string[];
  /** Jumlah penugasan yang diharapkan per periode (dari baris sumber). */
  expectedPerPeriod: Record<string, number>;
}

export interface PlanOptions {
  /** Override nama kanonik per NIM (file keputusan privat). */
  nameOverrides?: Record<string, string>;
}

const NIM_PATTERN = /^[0-9]{8,15}$/;

function pickCanonicalName(variants: string[]): string {
  // Nama terpanjang tanpa titik singkatan dianggap paling lengkap; seri -> yang pertama muncul.
  return [...variants].sort((a, b) => b.replace(/\./g, "").length - a.replace(/\./g, "").length)[0];
}

export function maskNim(nim: string): string {
  return nim.length <= 2 ? "**" : `${"•".repeat(nim.length - 2)}${nim.slice(-2)}`;
}

export function buildImportPlan(rows: RawRosterRow[], options: PlanOptions = {}): ImportPlan {
  const errors: string[] = [];
  const outcomes: RowOutcome[] = [];
  const cabinetBySheet = new Map(CABINETS.map((c) => [c.name, c]));

  const personRows = new Map<string, RawRosterRow[]>();
  const units = new Map<string, PlannedUnit>();
  const unitCounter = new Map<string, number>();
  const memberships = new Map<string, PlannedMembership>();
  const expectedPerPeriod: Record<string, number> = {};
  const usedCabinets = new Set<string>();

  for (const row of rows) {
    const ref = `${row.sheet}!${row.rowNumber}`;
    const reject = (message: string) => {
      outcomes.push({ sheet: row.sheet, rowNumber: row.rowNumber, state: "rejected", message });
      errors.push(`${ref}: ${message}`);
    };

    const cabinet = cabinetBySheet.get(row.sheet);
    if (!cabinet) {
      reject(`sheet tidak dikenal "${row.sheet}"`);
      continue;
    }
    if (normalizeKey(row.cabinet) !== normalizeKey(cabinet.name)) {
      reject(`kolom Kabinet "${row.cabinet}" tidak cocok dengan sheet`);
      continue;
    }
    if (!cabinet.sourcePeriodLabels.includes(row.period.trim())) {
      reject(`periode "${row.period}" tidak dikenal untuk ${cabinet.name}`);
      continue;
    }
    if (row.nimWasNumeric) {
      reject("NIM tersimpan sebagai angka; ubah kolom NIM menjadi teks agar nol di depan tidak hilang");
      continue;
    }
    if (!NIM_PATTERN.test(row.nim)) {
      reject("NIM kosong atau format tidak valid");
      continue;
    }
    if (!row.fullName) {
      reject("nama kosong");
      continue;
    }
    const unit = resolveUnit(row.unit);
    if (!unit) {
      reject(`divisi "${row.unit}" belum dipetakan`);
      continue;
    }
    const positionKey = resolvePosition(row.position, unit.kind);
    if (!positionKey) {
      reject(`jabatan "${row.position}" belum dipetakan`);
      continue;
    }

    usedCabinets.add(cabinet.slug);
    let duplicate = true;

    for (const period of cabinet.periods) {
      expectedPerPeriod[period.slug] = (expectedPerPeriod[period.slug] ?? 0) + 1;

      const unitKey = `${period.slug}/${unit.slug}`;
      if (!units.has(unitKey)) {
        const n = unitCounter.get(period.slug) ?? 0;
        unitCounter.set(period.slug, n + 1);
        units.set(unitKey, {
          periodSlug: period.slug,
          slug: unit.slug,
          kind: unit.kind,
          name: row.unit.trim(),
          displayOrder: unit.kind === "core" ? 0 : unit.kind === "dpp" ? 10 : 100 + n * 10,
        });
      }

      const membershipKey = `${row.nim}|${period.slug}|${unit.slug}|${positionKey}`;
      if (!memberships.has(membershipKey)) {
        duplicate = false;
        memberships.set(membershipKey, {
          nim: row.nim,
          periodSlug: period.slug,
          unitSlug: unit.slug,
          positionKey,
          historicalTitle: row.position.trim(),
          sortOrder: (POSITION_RANK[positionKey] ?? 100) * 1000 + row.rowNumber,
          source: { sheet: row.sheet, rowNumber: row.rowNumber },
        });
      } else {
        // Penugasan identik tidak dihitung dua kali dalam ekspektasi.
        expectedPerPeriod[period.slug] -= 1;
      }
    }

    if (duplicate) {
      outcomes.push({
        sheet: row.sheet,
        rowNumber: row.rowNumber,
        state: "skipped_identical",
        message: "penugasan identik sudah ada di baris lain",
      });
      continue;
    }

    const list = personRows.get(row.nim) ?? [];
    list.push(row);
    personRows.set(row.nim, list);
    outcomes.push({ sheet: row.sheet, rowNumber: row.rowNumber, state: "valid", message: null });
  }

  // Orang
  const reviews: PlannedReview[] = [];
  const persons: PlannedPerson[] = [];
  const usedSlugs = new Set<string>();

  for (const [nim, list] of personRows) {
    const variants = [...new Set(list.map((r) => r.fullName))];
    const override = options.nameOverrides?.[nim];
    const fullName = override ?? pickCanonicalName(variants);

    if (variants.length > 1) {
      reviews.push({
        nim,
        reason: "name_mismatch",
        detail: {
          variants,
          chosen: fullName,
          chosenBy: override ? "decision_file" : "longest_variant",
          rows: list.map((r) => `${r.sheet}!${r.rowNumber}`),
        },
      });
    }

    // Status verifikasi terlemah di antara baris menentukan status orang.
    const statuses = list.map((r) => resolveVerification(r.verification));
    const order: VerificationStatus[] = ["not_found", "needs_review", "unverified", "pddikti_matched", "verified"];
    const verification = statuses.sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];

    const base = slugify(fullName) || "pengurus";
    let slug = base;
    for (let i = 2; usedSlugs.has(slug); i++) slug = `${base}-${i}`;
    usedSlugs.add(slug);

    const latest = list[list.length - 1];
    persons.push({
      nim,
      fullName,
      nameVariants: variants,
      verification,
      sourceUrl: latest.sourceUrl || null,
      pddiktiName: latest.pddiktiName || null,
      notes: [...new Set(list.map((r) => r.notes).filter(Boolean))].join(" | ") || null,
      slug,
    });
  }

  // Nama sama, NIM berbeda: jangan digabung, tandai.
  const byName = new Map<string, PlannedPerson[]>();
  for (const p of persons) {
    const key = normalizeKey(p.fullName);
    byName.set(key, [...(byName.get(key) ?? []), p]);
  }
  for (const [, group] of byName) {
    if (group.length > 1) {
      for (const p of group) {
        reviews.push({
          nim: p.nim,
          reason: "possible_duplicate",
          detail: { name: p.fullName, sameNameCount: group.length },
        });
      }
    }
  }

  const cabinets = CABINETS.filter((c) => usedCabinets.has(c.slug));
  const periods = cabinets.flatMap((c) => c.periods.map((p) => ({ ...p, cabinetSlug: c.slug })));

  return {
    cabinets,
    periods,
    units: [...units.values()],
    persons,
    memberships: [...memberships.values()],
    reviews,
    rows: outcomes,
    errors,
    expectedPerPeriod,
  };
}

/** Ringkasan aman untuk ditampilkan/disimpan: tanpa NIM penuh. */
export function summarizePlan(plan: ImportPlan) {
  const membershipsPerPeriod: Record<string, number> = {};
  for (const m of plan.memberships) {
    membershipsPerPeriod[m.periodSlug] = (membershipsPerPeriod[m.periodSlug] ?? 0) + 1;
  }
  return {
    sourceRows: plan.rows.length,
    validRows: plan.rows.filter((r) => r.state === "valid").length,
    skippedIdentical: plan.rows.filter((r) => r.state === "skipped_identical").length,
    rejectedRows: plan.rows.filter((r) => r.state === "rejected").length,
    cabinets: plan.cabinets.length,
    periods: plan.periods.length,
    units: plan.units.length,
    persons: plan.persons.length,
    memberships: plan.memberships.length,
    membershipsPerPeriod,
    expectedPerPeriod: plan.expectedPerPeriod,
    reviews: {
      nameMismatch: plan.reviews.filter((r) => r.reason === "name_mismatch").length,
      possibleDuplicate: plan.reviews.filter((r) => r.reason === "possible_duplicate").length,
    },
    errors: plan.errors.length,
  };
}
