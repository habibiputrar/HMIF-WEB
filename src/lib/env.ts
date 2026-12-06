import "server-only";
import { z } from "zod";

/**
 * Validasi environment sisi server.
 * Variabel fitur opsional hanya diwajibkan ketika fitur itu dipakai,
 * supaya keamanan tidak mati diam-diam karena env kosong.
 */

const optional = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const secret = (min = 32) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().min(min).optional());

const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional,

  SUPABASE_SERVICE_ROLE_KEY: optional,
  TURNSTILE_SECRET_KEY: optional,
  APPS_SCRIPT_URL: z
    .string()
    .trim()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.url({ protocol: /^https$/ }).optional()),
  APPS_SCRIPT_HMAC_SECRET: secret(),
  RECEIPT_TOKEN_SECRET: secret(),
  RATE_LIMIT_SECRET: secret(),
  EMAIL_API_KEY: optional,
  EMAIL_FROM: optional,
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    // Hanya nama variabel yang dilaporkan, tidak pernah nilainya.
    throw new Error(`Environment tidak valid: ${keys}`);
  }
  cached = parsed.data;
  return cached;
}

type Feature = "serviceRole" | "publicForms" | "aspirasi" | "rateLimit" | "email";

const required: Record<Feature, (keyof ServerEnv)[]> = {
  serviceRole: ["SUPABASE_SERVICE_ROLE_KEY"],
  publicForms: ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "RATE_LIMIT_SECRET"],
  aspirasi: ["APPS_SCRIPT_URL", "APPS_SCRIPT_HMAC_SECRET", "RECEIPT_TOKEN_SECRET"],
  rateLimit: ["RATE_LIMIT_SECRET"],
  email: ["EMAIL_API_KEY", "EMAIL_FROM"],
};

/** Lempar error bila fitur dipakai tanpa konfigurasi lengkap. */
export function requireFeatureEnv(feature: Feature): ServerEnv {
  const env = serverEnv();
  const missing = required[feature].filter((k) => !env[k]);
  if (missing.length > 0) {
    throw new Error(`Konfigurasi ${feature} belum lengkap: ${missing.join(", ")}`);
  }
  return env;
}
