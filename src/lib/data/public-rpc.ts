import "server-only";

/**
 * Pemanggil RPC baca publik (migration 011) sebagai role anon.
 *
 * - Produksi/staging: PostgREST Supabase dengan anon key TANPA sesi pengguna,
 *   sehingga halaman publik selalu melihat data yang sama dengan pengunjung anonim
 *   (pengurus yang login tidak membocorkan draft ke cache publik).
 * - Pengembangan lokal tanpa Supabase: HMIF_DEV_DATABASE_URL menunjuk PostgreSQL
 *   disposable; query dijalankan dengan `set local role anon` sehingga RLS dan grant
 *   yang berlaku tetap sama. Jalur ini ditolak di Vercel.
 */

export class PublicDataError extends Error {}

type Args = Record<string, string | number | boolean | null>;

export async function callPublicRpc<T>(fn: string, args: Args = {}): Promise<T | null> {
  if (!/^public_[a-z_]+$/.test(fn)) throw new PublicDataError("Nama RPC tidak valid");

  const devUrl = process.env.HMIF_DEV_DATABASE_URL;
  if (devUrl) {
    if (process.env.VERCEL) throw new PublicDataError("HMIF_DEV_DATABASE_URL tidak boleh dipakai di Vercel");
    return callViaPostgres<T>(devUrl, fn, args);
  }
  return callViaSupabase<T>(fn, args);
}

async function callViaSupabase<T>(fn: string, args: Args): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new PublicDataError("Konfigurasi Supabase publik belum diatur");

  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    // Isi respons tidak diteruskan ke pengunjung.
    throw new PublicDataError(`RPC ${fn} gagal (${response.status})`);
  }
  return (await response.json()) as T | null;
}

async function callViaPostgres<T>(connectionString: string, fn: string, args: Args): Promise<T | null> {
  const { Client } = await import("pg");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("begin");
    await client.query("set local role anon");
    await client.query(`select set_config('request.jwt.claims', '{"role":"anon"}', true)`);
    const names = Object.keys(args);
    const params = names.map((name, i) => `p_${name} => $${i + 1}`).join(", ");
    const result = await client.query<{ result: T | null }>(
      `select public.${fn}(${params}) as result`,
      names.map((n) => args[n]),
    );
    await client.query("commit");
    return result.rows[0]?.result ?? null;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

/** URL publik objek di bucket public-media. */
export function publicMediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/storage/v1/object/public/public-media/${key.split("/").map(encodeURIComponent).join("/")}`;
}
