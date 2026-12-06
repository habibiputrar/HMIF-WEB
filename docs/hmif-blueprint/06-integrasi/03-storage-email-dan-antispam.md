# Storage, notification, anti-spam dan konfigurasi

## Bucket
- `public-media`: approved logos, images, thumbnails and public documents. Read public; writes via authorized publish pipeline. Never upload PII or raw proposal here.
- `private-media`: original uploads, review, proposals, letter outputs, sensitive attachments. Read only authorized scope or short-lived signed URL generated after permission check.
- `import-staging`: data roster; restricted identity.manage, retention short, do not expose signed URL to other roles.

Object key `period-id/unit-id/random-uuid.ext` (global setting assets use controlled prefix). Do not include NIM, personal name or raw user filename in path. Validate magic bytes/MIME/size, strip unsafe metadata, reject SVG uploads unless sanitized or trusted admin asset (logo source PNG). Rich text sanitization, approved embed allowlist, CSP appropriate to platform. Delete storage objects after reference count check; rollback metadata if upload fails; background cleanup only with real scheduled task, otherwise documented manual runbook.

## Email
Optional transactional mail for partnership/volunteer/status when contact given and consent; provider and verified sender configured separately. No Gmail per pengurus. No email recovery to internal username suffix. Do not promise notifications if no provider configured; in-app receipt/status still works. No sensitive message body in email; use safe link/verification. Mail retry idempotent and failure tracked in portal, no rollback of successful request just because email fails.

## Turnstile dan rate limit
Public form renders challenge, token verified by server against secret and expected hostname/action. Tokens not reused; refresh after failure. Rate limiter persistent (DB or supported service), not only in-memory on serverless. Proposed initial thresholds: login 5 attempts/15 min per identifier + coarse network bucket; form 5/10 min per network bucket and service, tune based on legitimate campus shared network. Don't block all users behind one NAT unnecessarily. Hash identifiers using server secret; minimize retention. Respond 429 with retry-after. Do not use CAPTCHA for auth as substitute for permission checking.

## Environment variable contract
Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or supported publishable key), `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SITE_URL`.
Server only: `SUPABASE_SERVICE_ROLE_KEY` (limited paths), `TURNSTILE_SECRET_KEY`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_HMAC_SECRET`, `RECEIPT_TOKEN_SECRET`, `RATE_LIMIT_SECRET`, optional `EMAIL_API_KEY`, `EMAIL_FROM`. Adapt key naming to SDK version and provider; no real secret in `.env.example`. Separate local/staging/prod; no production secret in preview deployment with untrusted PR. Validate required env at startup per enabled feature, not disable security silently. Rotate keys during handover, document owner and access. Avoid `NEXT_PUBLIC_` prefix for secrets.
