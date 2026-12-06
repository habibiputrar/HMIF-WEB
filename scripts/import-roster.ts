/**
 * Impor roster pengurus dari spreadsheet privat.
 *
 *   Pratinjau (tanpa database):
 *     npm run import:roster -- --file "private-data/Pendataan_NIM_HMIF_Unand_154_Entri(1).xlsx"
 *
 *   Commit ke database (DATABASE_URL di .env.local):
 *     npm run import:roster -- --file "<file>" --commit --actor identitas@sistem.hmif
 *
 * Output layar dan laporan tidak memuat NIM penuh. Laporan disimpan di private-data/import-output/.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import { Pool } from "pg";
import { commitImportPlan, ImportError } from "../src/features/organization/roster/commit";
import { parseRosterWorkbook } from "../src/features/organization/roster/parse";
import { buildImportPlan, maskNim, summarizePlan, type ImportPlan } from "../src/features/organization/roster/plan";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", ""]);

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) {
      try {
        process.loadEnvFile(file);
      } catch {
        // abaikan; variabel bisa diberikan langsung lewat environment
      }
    }
  }
}

function databaseHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get("host")?.startsWith("/") ? "" : parsed.hostname;
  } catch {
    throw new ImportError("DATABASE_URL tidak valid");
  }
}

function renderReport(plan: ImportPlan, sourceName: string, extra: string[] = []): string {
  const s = summarizePlan(plan);
  const lines: string[] = [];
  lines.push(`# Laporan impor roster`, "");
  lines.push(`Sumber: ${sourceName}`, `Waktu: ${new Date().toISOString()}`, "");
  lines.push(`| Ukuran | Jumlah |`, `|---|---:|`);
  lines.push(`| Baris sumber | ${s.sourceRows} |`);
  lines.push(`| Baris valid | ${s.validRows} |`);
  lines.push(`| Baris identik dilewati | ${s.skippedIdentical} |`);
  lines.push(`| Baris ditolak | ${s.rejectedRows} |`);
  lines.push(`| Orang unik (per NIM) | ${s.persons} |`);
  lines.push(`| Kabinet / periode / unit | ${s.cabinets} / ${s.periods} / ${s.units} |`);
  lines.push(`| Penugasan | ${s.memberships} |`, "");

  lines.push(`## Penugasan per periode`, "", `| Periode | Rencana | Dari sumber |`, `|---|---:|---:|`);
  for (const p of plan.periods) {
    lines.push(`| ${p.slug} (${p.status}) | ${s.membershipsPerPeriod[p.slug] ?? 0} | ${s.expectedPerPeriod[p.slug] ?? 0} |`);
  }
  lines.push("");

  const nameReviews = plan.reviews.filter((r) => r.reason === "name_mismatch");
  if (nameReviews.length) {
    lines.push(`## Ejaan nama berbeda untuk NIM yang sama (review dibuka)`, "");
    for (const r of nameReviews) {
      const d = r.detail as { variants: string[]; chosen: string; rows: string[] };
      lines.push(`- NIM ${maskNim(r.nim ?? "")}: ${d.variants.map((v) => `"${v}"`).join(" / ")} -> dipakai "${d.chosen}" (${d.rows.join(", ")})`);
    }
    lines.push("");
  }

  const dupReviews = plan.reviews.filter((r) => r.reason === "possible_duplicate");
  if (dupReviews.length) {
    lines.push(`## Nama sama dengan NIM berbeda (tidak digabung, review dibuka)`, "");
    for (const r of dupReviews) {
      lines.push(`- ${(r.detail as { name: string }).name} (NIM ${maskNim(r.nim ?? "")})`);
    }
    lines.push("");
  }

  const multi = plan.persons.filter((p) => plan.memberships.filter((m) => m.nim === p.nim).length > 1);
  lines.push(`## Orang dengan lebih dari satu penugasan: ${multi.length}`, "");
  for (const p of multi) {
    const ms = plan.memberships.filter((m) => m.nim === p.nim);
    lines.push(`- ${p.fullName}: ${ms.map((m) => `${m.periodSlug} ${m.historicalTitle}`).join("; ")}`);
  }
  lines.push("");

  const skipped = plan.rows.filter((r) => r.state !== "valid");
  if (skipped.length) {
    lines.push(`## Baris dilewati/ditolak`, "");
    for (const r of skipped) lines.push(`- ${r.sheet}!${r.rowNumber}: ${r.state} — ${r.message}`);
    lines.push("");
  }

  if (extra.length) lines.push(...extra, "");
  return lines.join("\n");
}

async function main() {
  loadEnv();
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      commit: { type: "boolean", default: false },
      actor: { type: "string" },
      decisions: { type: "string", default: "private-data/import-decisions.json" },
      "allow-remote": { type: "boolean", default: false },
    },
  });

  if (!values.file) throw new ImportError("Wajib: --file <path spreadsheet>");
  const filePath = resolve(values.file);
  if (!existsSync(filePath)) throw new ImportError("File tidak ditemukan");

  const checksum = createHash("sha256").update(readFileSync(filePath)).digest("hex");
  const sourceName = basename(filePath);

  let nameOverrides: Record<string, string> | undefined;
  if (values.decisions && existsSync(values.decisions)) {
    const parsed = JSON.parse(readFileSync(values.decisions, "utf8")) as { names?: Record<string, string> };
    nameOverrides = parsed.names;
  }

  const parsed = parseRosterWorkbook(filePath);
  if (parsed.problems.length) throw new ImportError(`Struktur file bermasalah:\n- ${parsed.problems.join("\n- ")}`);

  const plan = buildImportPlan(parsed.rows, { nameOverrides });
  const summary = summarizePlan(plan);

  console.log(`Sumber      : ${sourceName}`);
  console.log(`Baris       : ${summary.sourceRows} (valid ${summary.validRows}, identik ${summary.skippedIdentical}, ditolak ${summary.rejectedRows})`);
  console.log(`Orang unik  : ${summary.persons}`);
  console.log(`Penugasan   : ${summary.memberships}`);
  for (const p of plan.periods) {
    console.log(`  ${p.slug.padEnd(28)} ${String(summary.membershipsPerPeriod[p.slug] ?? 0).padStart(3)}  (${p.status})`);
  }
  console.log(`Review      : ${summary.reviews.nameMismatch} ejaan nama, ${summary.reviews.possibleDuplicate} kemungkinan duplikat`);
  if (plan.errors.length) {
    console.log(`\nKesalahan (${plan.errors.length}):`);
    for (const e of plan.errors) console.log(`  - ${e}`);
  }

  const outDir = resolve("private-data/import-output");
  mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  if (!values.commit) {
    const reportPath = resolve(outDir, `pratinjau-${stamp}.md`);
    writeFileSync(reportPath, renderReport(plan, sourceName, ["Mode: pratinjau (tidak ada data yang ditulis)."]));
    console.log(`\nPratinjau saja. Laporan: ${reportPath}`);
    console.log(`Untuk menulis ke database: tambahkan --commit --actor <username petugas identitas>`);
    process.exitCode = plan.errors.length ? 1 : 0;
    return;
  }

  if (plan.errors.length) throw new ImportError("Commit dibatalkan karena masih ada kesalahan");
  if (!values.actor) throw new ImportError("Wajib: --actor <username dengan izin identity.manage>");

  const url = process.env.DATABASE_URL;
  if (!url) throw new ImportError("DATABASE_URL belum diatur (server only, jangan dibagikan)");
  const host = databaseHost(url);
  if (!LOCAL_HOSTS.has(host) && !values["allow-remote"]) {
    throw new ImportError(`Target database bukan lokal (${host}). Tambahkan --allow-remote bila memang disengaja.`);
  }
  console.log(`\nTarget database: ${host || "socket lokal"}`);

  const rowPayloads = new Map<string, Record<string, unknown>>();
  for (const r of parsed.rows) {
    rowPayloads.set(`${r.sheet}!${r.rowNumber}`, {
      fullName: r.fullName,
      nim: r.nim,
      cabinet: r.cabinet,
      period: r.period,
      unit: r.unit,
      position: r.position,
      verification: r.verification,
    });
  }

  const pool = new Pool({ connectionString: url, max: 1 });
  const client = await pool.connect();
  try {
    const result = await commitImportPlan(client, {
      plan,
      sourceName,
      checksum,
      actorUsername: values.actor,
      rowPayloads,
    });
    const extra = [
      `## Hasil commit`,
      "",
      `Batch: ${result.batchId}`,
      `Orang baru ${result.createdPersons}, dipakai ulang ${result.reusedPersons}; penugasan baru ${result.createdMemberships}, sudah ada ${result.existingMemberships}; periode baru ${result.createdPeriods}; unit baru ${result.createdUnits}; review dibuka ${result.reviewsOpened}.`,
      "",
      `| Periode | Sumber | Database |`,
      `|---|---:|---:|`,
      ...result.reconciliation.map((r) => `| ${r.periodSlug} | ${r.expected} | ${r.actual} |`),
    ];
    const reportPath = resolve(outDir, `commit-${stamp}.md`);
    writeFileSync(reportPath, renderReport(plan, sourceName, extra));
    console.log(`\nCommit berhasil. Batch ${result.batchId}`);
    console.log(`Orang baru ${result.createdPersons}, penugasan baru ${result.createdMemberships}, review ${result.reviewsOpened}`);
    console.log(`Rekonsiliasi: ${result.reconciliation.map((r) => `${r.periodSlug} ${r.actual}/${r.expected}`).join(", ")}`);
    console.log(`Laporan: ${reportPath}`);
    console.log(`Catatan: periode belum dipublikasikan dan pengurus belum public_visible; diatur admin di portal.`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  // Jangan cetak stack/payload yang bisa memuat data pribadi.
  const message = error instanceof ImportError ? error.message : `Gagal: ${(error as Error)?.message ?? "tidak diketahui"}`;
  console.error(`\n${message}`);
  process.exitCode = 1;
});
