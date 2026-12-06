# Kontrak API dan validasi

API route `/api/v1` atau server actions setara; nama di bawah kontrak referensi, bukan endpoint yang sudah dibuat. Respons JSON `{ data, error, requestId }`; error berisi code dan pesan aman, optional fieldErrors. Status 400 invalid JSON, 401 belum login, 403 scope ditolak, 404 tidak ditemukan, 409 conflict/duplicate, 422 validasi, 429 limit, 503 integrasi tidak tersedia. Paginasi limit default 20 max 100, sorting allowlist. Public DTO hanya kolom yang disetujui; no-store untuk auth, ticket, preview, private.

| Method/path | Akses | Input/output dan guard |
|---|---|---|
| GET `/public/periods` | publik | kabinet/periode terbit, tanpa PII |
| GET `/public/periods/:slug/members` | publik | unit,q,page; nama/jabatan/slug/avatar |
| GET `/public/content` | publik | kind,period,unit,q,category,page; published snapshot |
| GET `/public/content/:kind/:slug` | publik | approved payload dan media publik |
| GET `/public/settings` | publik | whitelist branding, kontak dan flags |
| POST `/auth/login` | publik | username,password; limit, generic error, cookie |
| POST `/auth/change-password` | sesi | password baru, verifikasi sesi, clear flag |
| POST `/auth/logout` | sesi | revoke/clear session |
| POST `/admin/accounts` | accounts.manage | personId,periodId,username,grants; provision one-time |
| POST `/admin/accounts/:id/reset` | accounts.manage | verifikasi administratif; token/password sekali |
| PATCH `/admin/accounts/:id` | accounts.manage | status/grants, audit, no self-grant |
| POST `/admin/periods` | organization.manage | cabinetId,label,dates; draft |
| POST `/admin/periods/:id/activate` | organization.manage | expected active period, reason; transaction |
| POST `/admin/imports` | identity.manage | file private; staging + preview |
| POST `/admin/imports/:id/commit` | identity.manage | resolved conflicts; transaction |
| PATCH `/admin/people/:id` | scoped organization/identity | whitelist fields, private separate, version |
| POST `/admin/content` | content.create | kind,unit,period,payload; draft |
| PATCH `/admin/content/:id` | edit permission | expectedVersion,payload; new revision |
| POST `/admin/content/:id/transition` | action permission | action,revisionId,reason,expectedVersion |
| POST `/admin/media/upload` | media.upload | MIME,bytes,scope; private staging |
| POST `/admin/media/:id/approve` | media.approve | rights/source, visibility; publish copy |
| POST `/public/aspirations` | public + captcha | category,message,anon,name?,contact?,consent; receipt |
| POST `/public/partnerships` | public + captcha | type,org,PIC,email,phone?,event?,proposal?,description,consent |
| POST `/public/volunteer/:id/apply` | public + captcha | form version, answers, contact, consent |
| POST `/public/events/:id/register` | public + captcha | answers, contact, consent; quota guard |
| POST `/public/letters`, `/public/loans`, `/public/contact` | public + captcha | feature enabled + validated domain fields |
| POST `/public/status` | receipt token | service type,ticketId,token; minimal status |
| GET `/admin/services/:type` | service permission | scope,state,page; private response |
| POST `/admin/services/:type/:id/transition` | service permission | action,publicNote?,privateNote?,expected state |
| PATCH `/admin/settings` | settings.manage | validated keys, approved media; audit |
| GET `/admin/audit` | audit.read | filters, redacted rows |

Public submit accepts `Idempotency-Key` UUID, stored scoped to service and hashed/unique as appropriate. Reusing key with different payload returns 409. For proposal and attachments use short-lived scoped upload intent (size/MIME), private bucket, server verifies uploaded object belongs to submission intent; do not accept arbitrary object keys. Finalize submit after storage validation; cleanup abandoned uploads. CSRF defense for cookie-authenticated mutation: origin allowlist/same-site cookie and appropriate token strategy; server verifies auth independently. Browser cannot set actor, role, state, assigned admin, published timestamp or verification status without explicit privileged route.

Example successful aspirasi response (illustration, not real):
```json
{"data":{"ticketId":"example-ticket","accessToken":"example-only","status":"received"},"error":null,"requestId":"example-request"}
```
Never log `accessToken`. If provider returns ambiguous success, status pending/unknown, not fabricated confirmation. All list responses filter on authorization before pagination/count. API integration tests must cover schema, invalid scope, concurrent transition and cache separation.
