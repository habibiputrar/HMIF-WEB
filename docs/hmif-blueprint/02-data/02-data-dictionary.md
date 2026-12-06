# Data dictionary kanonik PostgreSQL

Notasi: `!` wajib, `?` nullable, `UQ` unik, `FK` relasi. Semua ID UUID, timestamp `timestamptz` UTC (UI Asia/Jakarta), tanggal periode bertipe `date`. Default `created_at`, `updated_at` untuk tabel mutable. JSONB hanya untuk snapshot, metadata, atau konfigurasi yang memiliki schema runtime; jangan menyimpan relasi inti sebagai array JSON.

## Organisasi dan akses
| Tabel | Kolom utama | Constraint / catatan |
|---|---|---|
| cabinets | id!, name!, slug!, description?, archived_at? | UQ slug; tidak ada logo kabinet |
| cabinet_periods | id!, cabinet_id FK!, label!, slug!, starts_on?, ends_on?, status!, vision?, mission?, published_at? | UQ slug; start ≤ end; status draft/active/archived; max satu active |
| org_units | id!, period_id FK!, parent_id?, kind!, name!, slug!, description?, display_order! | UQ(period_id,slug), UQ(id,period_id); parent satu periode; kind core/dpp/division |
| positions | id!, key!, label!, display_rank! | UQ key; simpan label jabatan historis pada membership |
| people | id!, full_name!, public_slug!, photo_asset_id?, public_visible!, display_bio? | UQ public_slug; foto nullable; tidak menyimpan NIM |
| person_private | person_id PK/FK!, nim?, cohort_number?, verification_status!, source_url?, source_name?, verified_at?, notes? | NIM text, UQ partial jika valid; hanya petugas identitas; nomor angkatan nullable |
| memberships | id!, person_id FK!, period_id FK!, unit_id FK!, position_id FK!, historical_title!, sort_order!, status! | FK(unit_id,period_id), UQ(person_id,period_id,unit_id,position_id); jangan satukan 154 entri menjadi 141 jabatan |
| pdh_rules | id!, version!, prefix!, faculty_roman!, department_roman!, approved_by?, approved_at?, cohort_mapping! | mapping disahkan; immutable setelah dipakai |
| member_codes | id!, person_id FK!, rule_id FK!, code!, is_current!, issued_at!, issued_by! | UQ code; max satu current/person; koreksi via riwayat |
| accounts | id!, auth_user_id FK!, person_id FK?, period_id FK?, username!, status!, must_change_password! | UQ auth_user_id, username lowercase; system admin person/period nullable; tidak menyimpan password |
| roles | id!, key!, name! | UQ key |
| permissions | id!, key!, description! | UQ key |
| role_permissions | role_id FK!, permission_id FK! | PK pasangan |
| role_assignments | id!, account_id FK!, role_id FK!, period_id FK?, unit_id FK?, membership_id FK?, granted_by!, revoked_at? | scope global hanya allowlist; unit cocok periode; grant aktif unik; server validasi masa jabatan |
| identity_reviews | id!, person_id FK?, import_row_id FK?, reason!, state!, reviewed_by?, resolved_at?, decision? | bukti sensitif hanya petugas |
| import_batches | id!, source_name!, checksum!, status!, created_by!, summary! | UQ checksum per sumber bila commit; jangan simpan isi NIM di log |
| import_rows | id!, batch_id FK!, row_number!, payload_private!, state!, resolved_person_id? | UQ(batch,row_number); retensi staging terbatas |
| audit_logs | id!, actor_account_id FK?, action!, entity_type!, entity_id?, period_id?, request_id!, changes_redacted!, created_at! | append-only, tidak menyimpan token, password atau isi laporan |

## CMS dan media
| Tabel | Kolom utama | Constraint / catatan |
|---|---|---|
| content_items | id!, period_id FK!, unit_id FK?, kind!, slug!, author_account_id FK!, workflow_state!, current_revision_id?, published_revision_id?, published_at?, archived_at?, lock_version! | UQ(kind,slug); FK scope; workflow terpisah dari status terbit |
| content_revisions | id!, content_id FK!, revision_no!, title!, summary?, body_payload!, created_by!, created_at! | UQ(content_id,revision_no); immutable snapshot; subtype payload validated |
| approval_actions | id!, content_id FK!, revision_id FK!, actor_id FK!, action!, from_state!, to_state!, reason?, created_at! | revision harus milik content; append-only |
| articles | content_id PK/FK!, article_type!, category_hint?, seo_title?, seo_description? | news/article/announcement/opportunity; field publik dibaca dari snapshot |
| programs | content_id PK/FK!, planned_start?, planned_end?, operational_status!, pic_membership_id? | draft plan/approved/planned/ongoing/completed/cancelled; PIC scope valid |
| events | content_id PK/FK!, program_id FK?, start_at?, end_at?, venue?, registration_open_at?, registration_close_at?, capacity?, registration_enabled! | end ≥ start; capacity positif; publikasi ≠ pelaksanaan |
| albums | content_id PK/FK!, event_id FK?, cover_asset_id FK? | event satu periode bila diisi |
| media_assets | id!, period_id FK?, unit_id FK?, bucket!, object_key!, mime!, byte_size!, width?, height?, alt_text?, caption?, credit?, source_url?, rights_state!, visibility!, uploaded_by! | UQ(bucket,object_key); rights unknown/pending/approved/rejected; visibility private/public |
| content_media | content_id FK!, revision_id FK!, media_id FK!, purpose!, sort_order! | relasi snapshot; UQ(revision,media,purpose); cover tunggal/revision |
| album_items | album_id FK!, revision_id FK!, media_id FK!, sort_order!, caption? | UQ(revision,media); media berizin |
| categories | id!, kind!, name!, slug! | UQ(kind,slug) |
| content_categories | revision_id FK!, content_id FK!, category_id FK! | PK(revision_id,category_id); revision harus milik content |

## Layanan dan kemitraan
| Tabel | Kolom utama | Constraint / catatan |
|---|---|---|
| partners | id!, official_name!, website_url?, public_logo_asset_id?, public_description?, verified_at? | tidak mengasumsikan sponsor dari logo |
| partnership_applications | id!, period_id FK!, event_id FK?, kind!, organization_name!, pic_name!, email!, phone?, proposal_asset_id FK?, description!, state!, assigned_account_id FK?, receipt_hash!, idempotency_key!, consent_at! | privat; UQ idempotency_key; event scope valid |
| partnerships | id!, period_id FK!, partner_id FK!, event_id FK?, application_id FK?, kind!, starts_on?, ends_on?, state!, public_approved_at?, public_summary? | hanya tampil jika public_approved_at terisi dan status relevan |
| event_registrations | id!, event_id FK!, applicant_name!, contact!, answers_private!, state!, receipt_hash!, idempotency_key!, consent_at! | kuota atomik; private |
| volunteer_openings | id!, period_id FK!, unit_id FK?, event_id FK?, slug!, title!, requirements!, opens_at!, closes_at!, capacity?, state!, form_schema! | slug unik, state draft/open/closed/archived |
| volunteer_applications | id!, opening_id FK!, applicant_name!, contact!, answers_private!, state!, receipt_hash!, idempotency_key!, consent_at! | private, schema sesuai versi form |
| letter_requests | id!, period_id FK!, request_type!, applicant_name!, contact!, purpose!, input_asset_id?, output_asset_id?, state!, receipt_hash!, idempotency_key!, consent_at! | private; surat hanya kewenangan HMIF |
| inventory_items | id!, name!, asset_tag!, quantity_total!, state!, location_private? | UQ asset_tag; quantity >=0 |
| inventory_loans | id!, period_id FK!, item_id FK!, borrower_name!, contact!, quantity!, start_at!, end_at!, state!, receipt_hash!, idempotency_key! | qty >0; reservasi overlap tidak boleh overbooking |
| contact_messages | id!, period_id FK?, name!, email!, subject!, body!, state!, consent_at!, idempotency_key! | private; retensi |
| service_updates | id!, application_id FK?, registration_id FK?, volunteer_application_id FK?, letter_request_id FK?, loan_id FK?, contact_message_id FK?, actor_id FK!, from_state!, to_state!, public_note?, private_note?, created_at! | CHECK tepat satu target FK terisi; append-only |
| aspiration_receipts | id!, period_id FK!, request_key_hash!, external_ticket_id?, delivery_state!, created_at!, expires_at? | hanya metadata teknis opsional; UQ request_key_hash; isi/status pengaduan otoritatif di Sheets |

## Konfigurasi
| Tabel | Kolom | Aturan |
|---|---|---|
| site_settings | id!, singleton_key!, logo_asset_id?, hero_desktop_asset_id?, hero_mobile_asset_id?, hero_focal_point?, overlay_strength?, public_contacts!, theme_defaults! | satu row; validasi JSON; publik hanya whitelist fields |
| site_pages | id!, slug!, title!, draft_body!, published_body?, published_at?, updated_by! | draft privat; informasi sejarah/filosofi membutuhkan sumber |
| faq_items | id!, question!, answer!, category!, sort_order!, published! | sanitasi rich text |
| service_flags | key PK!, enabled!, updated_by!, reason? | backend juga menolak submit saat disabled |

## Indeks dan integritas
Indeks pada semua FK yang sering digunakan, `memberships(period_id,unit_id,sort_order)`, `content_items(period_id,kind,published_at DESC)`, `role_assignments(account_id,period_id) WHERE revoked_at IS NULL`, `partnership_applications(period_id,state)`, `audit_logs(period_id,created_at DESC)`. Gunakan full-text search publik hanya dari snapshot terbit. Jangan memberi akses `SELECT *` pada table private. JSON snapshot wajib divalidasi jenis konten sebelum review/publish.
