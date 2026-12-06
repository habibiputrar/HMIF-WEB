import type { PoolClient } from "pg";
import { maskNim, summarizePlan, type ImportPlan } from "./plan";

export interface CommitInput {
  plan: ImportPlan;
  sourceName: string;
  checksum: string;
  actorUsername: string;
  /** Payload staging per baris (sudah tanpa kolom yang tidak perlu). */
  rowPayloads: Map<string, Record<string, unknown>>;
}

export interface CommitResult {
  batchId: string;
  createdPersons: number;
  reusedPersons: number;
  createdMemberships: number;
  existingMemberships: number;
  createdUnits: number;
  createdPeriods: number;
  reviewsOpened: number;
  reconciliation: { periodSlug: string; expected: number; actual: number }[];
}

export class ImportError extends Error {}

/**
 * Menulis rencana impor dalam SATU transaksi. Gagal di mana pun -> rollback semua.
 * Koneksi memakai role pemilik tabel (melewati RLS) sehingga izin diperiksa eksplisit:
 * aktor wajib punya identity.manage aktif.
 */
export async function commitImportPlan(client: PoolClient, input: CommitInput): Promise<CommitResult> {
  const { plan } = input;
  if (plan.errors.length > 0) {
    throw new ImportError(`Rencana impor memiliki ${plan.errors.length} kesalahan; perbaiki sumber dulu`);
  }

  await client.query("begin");
  try {
    // Periode arsip dikunci trigger; impor data historis adalah koreksi berizin.
    await client.query("select set_config('hmif.archive_correction', 'on', true)");

    const actor = await client.query<{ id: string }>(
      `select a.id
       from public.accounts a
       where a.username = lower($1) and a.status = 'active'
         and exists (
           select 1
           from public.role_assignments ra
           join public.roles r on r.id = ra.role_id
           join public.role_permissions rp on rp.role_id = r.id
           join public.permissions p on p.id = rp.permission_id and p.key = 'identity.manage'
           left join public.cabinet_periods cp on cp.id = ra.period_id
           where ra.account_id = a.id and ra.revoked_at is null
             and ((ra.period_id is null and r.allow_global) or cp.status = 'active')
         )`,
      [input.actorUsername],
    );
    if (actor.rowCount !== 1) {
      throw new ImportError("Akun aktor tidak ditemukan, tidak aktif, atau tidak punya izin identity.manage");
    }
    const actorId = actor.rows[0].id;

    const already = await client.query(
      `select 1 from public.import_batches where source_name = $1 and checksum = $2 and status = 'committed'`,
      [input.sourceName, input.checksum],
    );
    if (already.rowCount) {
      throw new ImportError("File yang sama persis sudah pernah diimpor (checksum sama)");
    }

    const batch = await client.query<{ id: string }>(
      `insert into public.import_batches (source_name, checksum, status, created_by, summary)
       values ($1, $2, 'reviewing', $3, $4) returning id`,
      [input.sourceName, input.checksum, actorId, summarizePlan(plan)],
    );
    const batchId = batch.rows[0].id;
    await client.query("select set_config('hmif.request_id', $1, true)", [`import:${batchId}`]);

    // Staging baris (payload privat; diredaksi di akhir transaksi).
    const rowIds = new Map<string, string>();
    for (const r of plan.rows) {
      const key = `${r.sheet}!${r.rowNumber}`;
      const res = await client.query<{ id: string }>(
        `insert into public.import_rows (batch_id, sheet_name, row_number, payload_private, state, message)
         values ($1, $2, $3, $4, $5, $6) returning id`,
        [batchId, r.sheet, r.rowNumber, input.rowPayloads.get(key) ?? {}, r.state === "valid" ? "valid" : r.state, r.message],
      );
      rowIds.set(key, res.rows[0].id);
    }

    // Kabinet dan periode
    const cabinetIds = new Map<string, string>();
    for (const c of plan.cabinets) {
      const res = await client.query<{ id: string }>(
        `insert into public.cabinets (name, slug) values ($1, $2)
         on conflict (slug) do update set slug = excluded.slug
         returning id`,
        [c.name, c.slug],
      );
      cabinetIds.set(c.slug, res.rows[0].id);
    }

    let createdPeriods = 0;
    const periodIds = new Map<string, string>();
    for (const p of plan.periods) {
      const existing = await client.query<{ id: string }>(
        `select id from public.cabinet_periods where slug = $1`,
        [p.slug],
      );
      if (existing.rowCount) {
        periodIds.set(p.slug, existing.rows[0].id);
        continue;
      }
      // Tidak dipublikasikan otomatis: published_at null sampai admin menyetujui arsip.
      const res = await client.query<{ id: string }>(
        `insert into public.cabinet_periods (cabinet_id, label, slug, status) values ($1, $2, $3, $4) returning id`,
        [cabinetIds.get(p.cabinetSlug), p.label, p.slug, p.status],
      );
      periodIds.set(p.slug, res.rows[0].id);
      createdPeriods++;
    }

    // Unit
    let createdUnits = 0;
    const unitIds = new Map<string, string>();
    for (const u of plan.units) {
      const periodId = periodIds.get(u.periodSlug)!;
      const res = await client.query<{ id: string; inserted: boolean }>(
        `with ins as (
           insert into public.org_units (period_id, kind, name, slug, display_order)
           values ($1, $2, $3, $4, $5)
           on conflict (period_id, slug) do nothing
           returning id
         )
         select id, true as inserted from ins
         union all
         select id, false from public.org_units where period_id = $1 and slug = $4
         limit 1`,
        [periodId, u.kind, u.name, u.slug, u.displayOrder],
      );
      if (res.rows[0].inserted) createdUnits++;
      unitIds.set(`${u.periodSlug}/${u.slug}`, res.rows[0].id);
    }

    const positions = await client.query<{ id: string; key: string }>(`select id, key from public.positions`);
    const positionIds = new Map(positions.rows.map((p) => [p.key, p.id]));

    // Orang + identitas privat. Orang yang sudah ada (NIM sama) dipakai ulang, tidak ditimpa.
    let createdPersons = 0;
    let reusedPersons = 0;
    let reviewsOpened = 0;
    const personIds = new Map<string, string>();
    for (const person of plan.persons) {
      const found = await client.query<{ person_id: string; full_name: string }>(
        `select pp.person_id, pe.full_name
         from public.person_private pp join public.people pe on pe.id = pp.person_id
         where pp.nim = $1`,
        [person.nim],
      );
      if (found.rowCount) {
        personIds.set(person.nim, found.rows[0].person_id);
        reusedPersons++;
        if (found.rows[0].full_name !== person.fullName) {
          await client.query(
            `insert into public.identity_reviews (person_id, reason, state, decision)
             values ($1, 'name_mismatch', 'open', $2)`,
            [found.rows[0].person_id, { existing: found.rows[0].full_name, incoming: person.fullName, batchId }],
          );
          reviewsOpened++;
        }
        continue;
      }

      let slug = person.slug;
      for (let i = 2; ; i++) {
        const taken = await client.query(`select 1 from public.people where public_slug = $1`, [slug]);
        if (!taken.rowCount) break;
        slug = `${person.slug}-${i}`;
      }

      const created = await client.query<{ id: string }>(
        `insert into public.people (full_name, public_slug, public_visible) values ($1, $2, false) returning id`,
        [person.fullName, slug],
      );
      const personId = created.rows[0].id;
      await client.query(
        `insert into public.person_private (person_id, nim, verification_status, source_url, source_name, notes)
         values ($1, $2, $3, $4, $5, $6)`,
        [personId, person.nim, person.verification, person.sourceUrl, person.sourceUrl ? "PDDikti" : null, person.notes],
      );
      personIds.set(person.nim, personId);
      createdPersons++;
    }

    // Penugasan
    let createdMemberships = 0;
    let existingMemberships = 0;
    for (const m of plan.memberships) {
      const res = await client.query(
        `insert into public.memberships (person_id, period_id, unit_id, position_id, historical_title, sort_order)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (person_id, period_id, unit_id, position_id) do nothing`,
        [
          personIds.get(m.nim),
          periodIds.get(m.periodSlug),
          unitIds.get(`${m.periodSlug}/${m.unitSlug}`),
          positionIds.get(m.positionKey),
          m.historicalTitle,
          m.sortOrder,
        ],
      );
      if (res.rowCount) createdMemberships++;
      else existingMemberships++;
    }

    // Review identitas dari rencana
    for (const review of plan.reviews) {
      await client.query(
        `insert into public.identity_reviews (person_id, reason, state, decision) values ($1, $2, 'open', $3)`,
        [review.nim ? personIds.get(review.nim) ?? null : null, review.reason, review.detail],
      );
      reviewsOpened++;
    }

    // Rekonsiliasi: jumlah penugasan aktual per periode harus sama dengan sumber.
    const reconciliation: CommitResult["reconciliation"] = [];
    for (const [periodSlug, expected] of Object.entries(plan.expectedPerPeriod)) {
      const res = await client.query<{ n: string }>(
        `select count(*)::text as n from public.memberships where period_id = $1`,
        [periodIds.get(periodSlug)],
      );
      reconciliation.push({ periodSlug, expected, actual: Number(res.rows[0].n) });
    }
    const mismatch = reconciliation.filter((r) => r.actual !== r.expected);
    if (mismatch.length > 0) {
      throw new ImportError(
        `Rekonsiliasi gagal: ${mismatch.map((m) => `${m.periodSlug} sumber ${m.expected} vs database ${m.actual}`).join("; ")}`,
      );
    }

    // Tandai baris dan redaksi NIM di staging (minimisasi data).
    for (const r of plan.rows) {
      const key = `${r.sheet}!${r.rowNumber}`;
      const payload = input.rowPayloads.get(key) ?? {};
      const nim = typeof payload.nim === "string" ? payload.nim : "";
      await client.query(
        `update public.import_rows
           set state = case when state = 'valid' then 'committed' else state end,
               resolved_person_id = $2,
               payload_private = payload_private - 'nim' || jsonb_build_object('nim_masked', $3::text)
         where id = $1`,
        [rowIds.get(key), nim ? personIds.get(nim) ?? null : null, nim ? maskNim(nim) : null],
      );
    }

    const result: CommitResult = {
      batchId,
      createdPersons,
      reusedPersons,
      createdMemberships,
      existingMemberships,
      createdUnits,
      createdPeriods,
      reviewsOpened,
      reconciliation,
    };

    await client.query(
      `update public.import_batches set status = 'committed', committed_at = now(), summary = summary || $2 where id = $1`,
      [batchId, { result: { ...result, reconciliation } }],
    );
    await client.query(
      `insert into public.audit_logs (actor_account_id, action, entity_type, entity_id, request_id, changes_redacted)
       values ($1, 'import.commit', 'import_batch', $2, $3, $4)`,
      [
        actorId,
        batchId,
        `import:${batchId}`,
        {
          createdPersons,
          reusedPersons,
          createdMemberships,
          existingMemberships,
          createdPeriods,
          createdUnits,
          reviewsOpened,
        },
      ],
    );

    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}
